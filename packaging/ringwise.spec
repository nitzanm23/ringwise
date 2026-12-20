# RingWise: the PyInstaller build of the desktop app.
#
# Run from the repository root, after "npm run build:desktop" and installing ./python[build]:
#
#     pyinstaller packaging/ringwise.spec
#
# It makes dist/RingWise/ (Windows, a folder with RingWise.exe) or dist/RingWise.app (macOS).
# The game's built files are data files, so they are collected here: PyInstaller only follows
# Python imports. The release workflow then runs the build with --self-test, which fails if any
# of them is missing.

import os
import sys

from PyInstaller.utils.hooks import collect_data_files

from ringwise import __version__

MAC = sys.platform == "darwin"
# Paths in a spec file are read from the folder it runs in, so these start from the spec's own
ICONS = os.path.join(SPECPATH, "icons")

a = Analysis(
    [os.path.join(SPECPATH, "launch.py")],
    datas=collect_data_files("ringwise"),
    # Never used by RingWise, and large
    excludes=["tkinter", "matplotlib", "IPython", "pytest", "numpy"],
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="RingWise",
    console=False,
    icon=os.path.join(ICONS, "ringwise.icns" if MAC else "ringwise.ico"),
)

coll = COLLECT(exe, a.binaries, a.datas, name="RingWise")

if MAC:
    app = BUNDLE(
        coll,
        name="RingWise.app",
        icon=os.path.join(ICONS, "ringwise.icns"),
        bundle_identifier="com.nm-dev.ringwise",
        version=__version__,
        info_plist={
            "CFBundleDisplayName": "RingWise",
            "CFBundleShortVersionString": __version__,
            "NSHighResolutionCapable": True,
            "LSMinimumSystemVersion": "14.0",
            "LSApplicationCategoryType": "public.app-category.puzzle-games",
        },
    )
