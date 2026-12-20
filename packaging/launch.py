"""RingWise: starts the desktop app inside the PyInstaller build.

PyInstaller packs a script rather than a package's entry point, so this one calls the same
main() as the ringwise-desktop command.
"""

import sys

from ringwise.desktop.app import main

if __name__ == "__main__":
    sys.exit(main())
