# The people of Thunder Shift

Fifteen people, made in code from the CC0 base body of [MakeHuman](https://github.com/makehumancommunity/makehuman): only its data
files (`base.obj`, targets, rig, weights) are read, none of its program code is used. Skin, eyes, hair, clothes and shoes are made here.

```bash
pip install numpy pillow
for f in ao dec rend; do gcc -O3 -shared -fPIC -o $f.so $f.c -lm; done
export MAKEHUMAN=/path/to/makehuman/makehuman      # the folder that holds data/
python3 people.py x veer                           # picture p_veer.png: face, side, front, back
python3 export.py veer pip badge_                  # out/veer.gz ... (badge is written badge_)
python3 into-page.py                               # into index.html
```

`body.py` shapes the body, `cast.py` has the tools (cloth, hair, shoes), `people.py` the fifteen people, `stance.py` the poses,
`export.py` the small file format that `people` in `index.html` unpacks.
