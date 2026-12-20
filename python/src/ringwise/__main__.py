"""Lets the command line run with python -m ringwise, the same as the ringwise command."""

import sys

from .cli import main

if __name__ == "__main__":
    sys.exit(main())
