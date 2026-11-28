---
{
  "name": "Flick",
  "tagline": "Pixel Watch 3 hand gestures, backported to the Pixel Watch 2.",
  "platform": "wear",
  "order": 10,
  "repo": "draumaz/flick",
  "localPath": "flick",
  "package": "dev.flick.logger",
  "license": "",
  "color": "#7A5A00",
  "icon": "pinch",
  "shape": "soft-burst",
  "requires": ["Pixel Watch 2", "adb, to install and grant access"],
  "screenshots": []
}
---
The Pixel Watch 3 added two hand gestures: **double pinch** and **wrist turn**. The Pixel Watch 2
has no gesture sensor, so Flick detects both from the accelerometer and gyroscope, then uses an
accessibility service to do what Google's version would do on that screen. The motion sensors only
run while a gesture has something to do.

## What the gestures do

| Gesture | Action |
|---|---|
| Double pinch | Answer a call, snooze an alarm, stop a timer, start or stop the stopwatch |
| Double pinch | Take a photo, play or pause media, open At a Glance |
| Double pinch | Scroll alerting notifications, then send the first Smart Reply |
| Wrist turn | Silence a call, dismiss an alarm, close a notification, go back |

When the screen is off, a double pinch plays or pauses media. Under **Advanced** you can have a
wrist turn decline calls and snooze alarms instead, turn off universal back, change haptics, or
flip the wrist-turn direction.

Some actions are still untested on real hardware, like answering a real call or scrolling Wallet
cards. The [README](https://github.com/draumaz/flick#feature-parity-with-googles-list) has the
full list with what's been tested.

## Installing

Flick is sideloaded over adb. Accessibility and notification access can't be granted from the
watch for a sideloaded app, so adb does that too.

```sh
cd sensorlogger && ./build.sh
adb install -r -g build/flicklogger.apk
adb shell settings put secure enabled_accessibility_services dev.flick.logger/dev.flick.logger.FlickAccessibilityService
adb shell settings put secure accessibility_enabled 1
adb shell cmd notification allow_listener dev.flick.logger/dev.flick.logger.FlickNotificationListener
adb shell cmd notification allow_dnd dev.flick.logger
```

Building needs Android SDK build-tools 37, platform 36 and JDK 17 or newer. The third command
**replaces** your list of enabled accessibility services. If you already use one, read the list
first with `adb shell settings get secure enabled_accessibility_services` and join the entries
with `:`.

Then open **Flick** on the watch for the gesture switches, a tutorial, setup status and a practice
mode.

## How detection works

A double pinch is two sharp jolts through the watch face 150 to 650 ms apart, with a still wrist.
A wrist turn is a fast turn away from you followed by a slower turn back. Thresholds were tuned on
recordings from one person's right wrist: 35 of 36 wrist turns detected, with one false trigger
across seven recordings of everyday movement.
