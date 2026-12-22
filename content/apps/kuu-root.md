---
{
  "name": "kuu-root",
  "tagline": "Desktop Magisk v31+ rooting and unrooting helper for Kuu on the Surface Duo 1.",
  "platform": "desktop",
  "order": 30,
  "repo": "draumaz/kuu-root",
  "color": "#4F74B8",
  "icon": "terminal",
  "shape": "arch",
  "requires": ["Python 3.9 or newer", "adb and fastboot (Android platform-tools)", "Surface Duo 1 running Kuu with unlocked bootloader"],
  "screenshots": []
}
---
kuu-root roots and unroots a Surface Duo 1 running Kuu from a desktop computer, without adding a
root daemon or bridge to the ROM. It runs official Magisk v31+ `magiskboot` on the Duo over
unprivileged `adb shell`, verifies the patched image, installs Magisk Manager, and flashes only the
active `boot` slot through `fastbootd`.

## Installing

No third-party Python packages are required:

```sh
git clone https://github.com/draumaz/kuu-root.git
cd kuu-root
./kuu-root status
```

## Using it

Run `./kuu-root` with no arguments to open the local loopback web UI, or use the CLI directly:

```sh
./kuu-root status                              # inspect connected Surface Duo 1
./kuu-root root                                # patch and flash Magisk v31+ over USB fastbootd
./kuu-root root --boot-img ./wip-boot.img      # root a local WIP kernel and back it up first
./kuu-root root --dry-run                      # patch and verify without flashing
./kuu-root unroot                              # restore saved pre-root backup (or ROM stock boot)
./kuu-root unroot --stock                      # restore /system/etc/duo/boot.img from the device
```

## Safety checks

- Targets only devices reporting `ro.hardware=surfaceduo` and passes `-s <serial>` to every `adb`
  and `fastboot` call.
- Refuses to flash over wireless ADB (`status`, `patch-only`, and `--dry-run` still work).
- Verifies `unlocked == yes` and `is-userspace == yes` in `fastbootd` before flashing `boot_a` or
  `boot_b` (never flashes `boot` in bootloader mode, never touches `dtbo` or `userdata`).
- Saves a SHA-256-verified pre-root backup before patching so `unroot` returns to the exact kernel
  you started from.
