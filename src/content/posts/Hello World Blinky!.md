---
title: Hello World Blinky
genre: Essays
date: 2026-12-18
summary: Why the best tools step out of the way.
---


# Dependencies

## ST-Link tools
- `sudo apt install --reinstall stlink-tools`
- VSCode with extensions:
  - C/C++
  - Cortex-Debug

### Verify
```bash
which st-info st-flash st-util
ls /etc/udev/rules.d/ | grep -i stlink
```
- board actually detected
```bash
st-info --probe
```
- GDB server
```bash
st-util
```

## Other dependencies
- `arm-none-eabi-gcc`, `arm-none-eabi-gdb`, `arm-none-eabi-objcopy` — from the Arm GNU Toolchain tarball
- `make`
- `openocd`
- `picocom`
- `dialout` group membership (for `/dev/ttyACM0` access without sudo)

## ARM Toolchain Setup

Install the official Arm GNU Toolchain (do NOT use `apt install gcc-arm-none-eabi` — Ubuntu 22.04's repo version is outdated and can misbehave with newer libopencm3/CMSIS headers):

```bash
cd ~/Downloads
wget https://developer.arm.com/-/media/Files/downloads/gnu/13.2.rel1/binrel/arm-gnu-toolchain-13.2.rel1-x86_64-arm-none-eabi.tar.xz
sudo tar xf arm-gnu-toolchain-13.2.rel1-x86_64-arm-none-eabi.tar.xz -C /opt
```

**Check the extracted folder name exactly before setting PATH** — Arm's tarball may unpack with a capitalized `Rel1` (e.g. `arm-gnu-toolchain-13.2.Rel1-x86_64-arm-none-eabi`) rather than lowercase `rel1`. Linux paths are case-sensitive, so a mismatch here will silently break `which arm-none-eabi-gcc` later.

```bash
ls /opt/ | grep -i arm
```

Add the **exact** matching path to `~/.bashrc` (adjust casing to match what `ls` showed):

```bash
echo 'export PATH="/opt/arm-gnu-toolchain-13.2.Rel1-x86_64-arm-none-eabi/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Verify
```bash
which arm-none-eabi-gcc
which arm-none-eabi-gdb
which arm-none-eabi-objcopy
which arm-none-eabi-size
arm-none-eabi-gcc --version
```

All four `which` commands should return a path under `/opt/arm-gnu-toolchain-.../bin/`.

## Fixing `arm-none-eabi-gdb` (required for Cortex-Debug)

The prebuilt GDB binary in the Arm GNU Toolchain has two dependency issues on a stock Ubuntu 22.04 install. Both must be fixed for Cortex-Debug (and manual GDB debugging) to work.

## Issue 1 — missing `libncursesw.so.5`

Ubuntu 22.04 only ships ncurses version 6; the toolchain's GDB was built against version 5.

**Symptom:**
```
arm-none-eabi-gdb: error while loading shared libraries: libncursesw.so.5: cannot open shared object file: No such file or directory
```

**Fix** — confirm you only have `.so.6` on disk, then symlink it to satisfy the version-5 name:
```bash
find / -name "libncursesw.so*" 2>/dev/null
sudo ln -s /usr/lib/x86_64-linux-gnu/libncursesw.so.6 /usr/lib/x86_64-linux-gnu/libncursesw.so.5
```

If GDB still errors afterward, also symlink `libtinfo`:
```bash
find / -name "libtinfo.so*" 2>/dev/null
sudo ln -s /usr/lib/x86_64-linux-gnu/libtinfo.so.6 /usr/lib/x86_64-linux-gnu/libtinfo.so.5
```

## Issue 2 — GDB's embedded Python looks for Python 3.8

The prebuilt GDB has Python 3.8 support baked in at build time (expects the standard library at `/usr/lib/python3.8`). Ubuntu 22.04 ships Python 3.10 by default, so GDB's internal Python interpreter fails to initialize.

**Symptom:**
```
Fatal Python error: init_fs_encoding: failed to get the Python codec of the filesystem encoding
ModuleNotFoundError: No module named 'encodings'
```

**Fix** — install real Python 3.8 alongside your system Python (a snap-packaged `python38` will NOT work, since snaps are sandboxed and GDB can't see inside them):
```bash
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt update
sudo apt install python3.8
```

Then set `PYTHONHOME` so GDB reliably points at the right prefix, and make it persistent:
```bash
echo 'export PYTHONHOME=/usr' >> ~/.bashrc
source ~/.bashrc
```

### Verify both fixes
```bash
arm-none-eabi-gdb --version
```
Should print normal version info with no shared-library or Python errors.

**Important:** fully close and reopen VSCode after these fixes so its integrated terminal and the Cortex-Debug extension pick up the updated `PATH`/`PYTHONHOME` — VSCode does not always inherit a freshly-edited `~/.bashrc` from an already-running session.

## Cortex-Debug VSCode configuration

`cortex-debug.armToolchainPath` (user or workspace settings.json)

Cortex-Debug does not inherit your shell's `PATH`, so it needs the toolchain's `bin/` directory set explicitly:

```json
"cortex-debug.armToolchainPath": "/opt/arm-gnu-toolchain-13.2.Rel1-x86_64-arm-none-eabi/bin"
```

Add this as a top-level key in your global `settings.json` (Ctrl+Shift+P → "Preferences: Open User Settings (JSON)"), or scope it per-project in `.vscode/settings.json`.

 `c_cpp_properties.json` — fix `compilerPath`

If IntelliSense complains it can't find the compiler, the repo's default config usually points at `/usr/bin/arm-none-eabi-gcc`, which doesn't exist on this setup. Update it:

```json
{
    "configurations": [
        {
            "name": "Linux",
            "includePath": [
                "${workspaceFolder}/**",
                "${workspaceFolder}/bootloader/inc"
            ],
            "defines": [
                "STM32F4",
                "__ARM_ARCH_7EM__"
            ],
            "compilerPath": "/opt/arm-gnu-toolchain-13.2.Rel1-x86_64-arm-none-eabi/bin/arm-none-eabi-gcc",
            "cStandard": "c99",
            "cppStandard": "c++14",
            "intelliSenseMode": "gcc-arm"
        }
    ],
    "version": 4
}
```

This only affects IntelliSense (editor squiggles/autocomplete) — it does not affect whether `make` or Cortex-Debug actually build/flash correctly, since those use their own configured paths independently.

## Verifying the full chain manually (before trusting Cortex-Debug)

Useful as a standalone sanity check if Cortex-Debug ever misbehaves — isolates whether an issue is in VSCode's integration or in the underlying toolchain/board.

**Terminal 1:**
```bash
st-util
```
Should print the detected chip/memory info and `Listening at *:4242...`.

**Terminal 2:**
```bash
cd app
arm-none-eabi-gdb firmware.elf
```
Inside GDB:
```
target extended-remote localhost:4242
load
continue
```

**To exit cleanly:**
- `Ctrl-C` in the GDB terminal to halt execution and return to the `(gdb)` prompt
- `quit` (confirm with `y` if prompted) to exit GDB
- `Ctrl-C` in the `st-util` terminal to stop the GDB server

The flashed firmware keeps running on the board independently after you disconnect — quitting GDB/st-util does not stop or erase it.

# firmware.c

```c
# include<stdint.h>
# include<libopencm3/stm32/rcc.h>
# include<libopencm3/stm32/gpio.h>

# define LED_PORT (GPIOA)
# define LED_PIN (GPIO5)
static void rcc_setup(){
	rcc_clock_setup_pll(&rcc_hsi_configs[RCC_CLOCK_3V3_84MHZ]);
}

static void gpio_setup(){
	rcc_periph_clock_enable(RCC_GPIOA);
	gpio_mode_setup(LED_PORT, GPIO_MODE_OUTPUT, GPIO_PUPD_NONE,
	LED_PIN);
}

static void delay_cycles(uint32_t cycles_to_wait){
	for(uint32_t i = 0; i < cycles_to_wait; i++){
		__asm__("nop");
	}
}

int main(void){
	
	rcc_setup();
	gpio_setup();
	
	while(1){
		gpio_toggle(LED_PORT, LED_PIN);
		delay_cycles(84000000 / 4);
	}
	
	return 0;
}
```

Notes on the code:

- the two functions are made `static` in order to limit their scope to the current C program only 
- The Reset and Clock Control (RCC) peripheral in STM32 microcontrollers manages the clock tree, system oscillators, resets, and peripheral clock gating
- `pll` stands for the Phase Locked Loop and is what allows for one clock frequency to be taken in a input in order to generate another clock frequency as output, phased shifted. It is based on a feedback loop.
- the `rcc_clock_setup_pll` requires a `const struct*` which is already present within the libopencm3 library
- the `rcc_hsi_configs[RCC_CLOCK_3V3_84MHZ]` is the predefined values in an array form. This sets up the low-level configuration parameters like various frequencies. The clock frequency of this particular element of the array is 84MHz
- the `gpio_mode_setup()` sets the mode of individual pins. The parameters are the port, mode, pull up/down and the GPIOs
	- `GPIOA` -> the GPIO connected to the led is in port A
	- `GPIO_MODE_OUTPU` -> output mode
	- `GPIO_PUPD_NONE`-> pull down/up is similar to setting a default value to a pin when there is no voltage being driven through it('floating state').
	- `GPIO5` -> the definition can be expanded to note that it is simply `1 << 5`. This allows multiple GPIOs to be passed in to the function in a single function call to activate them through `|`(bitwise OR) operators, eg, `GPIO5 | GPIO6`
- It must be noted that `gpio_toggle()` cannot be used if we want to keep track of the current state of the pin(LED in this case)
- Every peripheral on the ARM Cortex is off by default to conserve power on unreliable or limited power supply. This is done by recieving a clock frequency from the chip. Every peripheral has its own clock. This is done by `rcc_periph_clock_enable()` for every individual port.
- Without setting the delay, the LED toggles at a very high rate of speed which would normally average out as an LED with 50% brightness for our eyes.
- The `__asm__("nop")` inline assembly is used to ensure that the for loop is not optimised out by the compiler. It must be noted that depending upon how aggressive of an optimization is applied, this statement may also be removed by the compiler.
- The number of cycles to wait for would generally be 84,000,000 in the case of a `NOP` (since a `NOP` executes in a single clock cycle), however, we also execute several instructions associated with the for loop which is ~4 instructions per loop. Hence, we wait for 84,000,000 / 4 cycles which would then equate to about 1 sec. ==It must be noted that `cycles_to_wait` does not actually equate to the actual clock cycles==

To execute,
1. `cd app`
2. `make`
3. Press play on the Cortex-Debugger

Things to expand upon:
- RCC
- PLL