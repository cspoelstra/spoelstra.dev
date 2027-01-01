#include <stdint.h>

#define EXPORT(name) __attribute__((export_name(#name))) name

// The stride is fixed so that resizing the visible board keeps its contents in place.
#define MAX_W 1024
#define MAX_H 1024
#define AT(x, y) ((y) * MAX_W + (x))

static uint8_t boards[2][MAX_W * MAX_H];
static uint8_t *cells = boards[0];
static uint8_t *next = boards[1];
// Per-cell brightness: newborns flash and settle while alive, then fade once dead.
static uint8_t glow[MAX_W * MAX_H];
static uint32_t pixels[MAX_W * MAX_H];
// RGBA color for every glow value.
static uint32_t palette[256];
static int width, height;
static uint32_t rng = 1;

enum { GLOW_BORN = 255, GLOW_ALIVE = 150, GLOW_DYING = 80 };

static uint32_t random_u32(void) {
  rng ^= rng << 13;
  rng ^= rng >> 17;
  rng ^= rng << 5;
  return rng;
}

static void set_cell(int x, int y, int alive) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  int i = AT(x, y);
  cells[i] = alive;
  glow[i] = alive ? GLOW_BORN : 0;
}

int EXPORT(max_width)(void) { return MAX_W; }
int EXPORT(max_height)(void) { return MAX_H; }
void EXPORT(seed)(uint32_t value) { rng = value ? value : 1; }

void EXPORT(resize)(int w, int h) {
  width = w < 1 ? 1 : w > MAX_W ? MAX_W : w;
  height = h < 1 ? 1 : h > MAX_H ? MAX_H : h;
}

void EXPORT(clear)(void) {
  __builtin_memset(cells, 0, MAX_W * MAX_H);
  __builtin_memset(glow, 0, MAX_W * MAX_H);
}

void EXPORT(randomize)(void) {
  for (int i = 0; i < MAX_W * MAX_H; i++) {
    cells[i] = (random_u32() >> 16) % 100 < 22;
    glow[i] = cells[i] ? GLOW_BORN : 0;
  }
}

// Drops a small random soup somewhere, to keep a settled board moving.
void EXPORT(sprinkle)(void) {
  enum { SIZE = 8 };
  int left = random_u32() % width, top = random_u32() % height;
  for (int y = 0; y < SIZE; y++)
    for (int x = 0; x < SIZE; x++)
      if (random_u32() >> 31) set_cell((left + x) % width, (top + y) % height, 1);
}

int EXPORT(get)(int x, int y) {
  return x >= 0 && y >= 0 && x < width && y < height && cells[AT(x, y)];
}

void EXPORT(line)(int x0, int y0, int x1, int y1, int alive) {
  int dx = x1 > x0 ? x1 - x0 : x0 - x1, sx = x0 < x1 ? 1 : -1;
  int dy = y1 > y0 ? y0 - y1 : y1 - y0, sy = y0 < y1 ? 1 : -1;
  int err = dx + dy;
  for (;;) {
    set_cell(x0, y0, alive);
    if (x0 == x1 && y0 == y1) return;
    int e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

void EXPORT(step)(void) {
  for (int y = 0; y < height; y++) {
    const uint8_t *up = cells + AT(0, y ? y - 1 : height - 1);
    const uint8_t *mid = cells + AT(0, y);
    const uint8_t *down = cells + AT(0, y + 1 < height ? y + 1 : 0);
    for (int x = 0; x < width; x++) {
      int l = x ? x - 1 : width - 1, r = x + 1 < width ? x + 1 : 0;
      int n = up[l] + up[x] + up[r] + mid[l] + mid[r] + down[l] + down[x] + down[r];
      int i = AT(x, y), alive = n == 3 || (n == 2 && mid[x]);
      next[i] = alive;
      if (alive)
        glow[i] = !mid[x] ? GLOW_BORN : glow[i] > GLOW_ALIVE + 15 ? glow[i] - 15 : GLOW_ALIVE;
      else
        glow[i] = mid[x] ? GLOW_DYING : glow[i] - (glow[i] + 7) / 8;
    }
  }
  uint8_t *previous = cells;
  cells = next;
  next = previous;
}

static void fill_palette(int from, int to, uint32_t a, uint32_t b) {
  for (int i = from; i <= to; i++) {
    uint32_t color = 0xff000000u;
    for (int shift = 0; shift < 24; shift += 8) {
      int ca = a >> shift & 0xff, cb = b >> shift & 0xff;
      color |= (uint32_t)(ca + (cb - ca) * (i - from) / (to - from)) << shift;
    }
    palette[i] = color;
  }
}

// Colors are 0xBBGGRR, matching the byte order of canvas pixels.
void EXPORT(set_colors)(uint32_t background, uint32_t trail, uint32_t alive, uint32_t born) {
  fill_palette(0, GLOW_DYING, background, trail);
  fill_palette(GLOW_DYING, GLOW_ALIVE, trail, alive);
  fill_palette(GLOW_ALIVE, GLOW_BORN, alive, born);
}

// Packs the visible board into width * height RGBA pixels, one per cell.
const uint32_t *EXPORT(render)(void) {
  uint32_t *out = pixels;
  for (int y = 0; y < height; y++)
    for (int x = 0; x < width; x++) *out++ = palette[glow[AT(x, y)]];
  return pixels;
}
