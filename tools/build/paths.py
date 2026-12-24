# Where things live. Downloads and half-finished files go in WORK, which git ignores.
import os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'
WORK=os.path.abspath(os.environ.get('HEADLINER_WORK',ROOT+'work'))+'/'
os.makedirs(WORK,exist_ok=True)
