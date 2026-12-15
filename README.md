# Never Seen It

[![make.fun](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f.svg)](https://make.fun/c/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)
[![rank](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/Auuuaa/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f-entry/rank.svg)](https://make.fun/c/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)
[![reward](https://make.fun/badge/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f/Auuuaa/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f-entry/reward.svg)](https://make.fun/c/u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-deny-everything-the-golden-retriever-sofa-a1738a9f)

An entry for the make.fun contest "Deny Everything: The Golden Retriever Sofa Cushion Contest".

`main.ts` is a self-contained Node 22 program (standard library only, nothing to install) that draws one editorial cartoon pixel by pixel — a golden retriever sitting proudly in the exploded stuffing of a teal sofa cushion, one paw raised in denial, a crooked halo over a wig of fluff, and a speech bubble that says it all: "NEVER SEEN IT." The picture is rendered at double size and averaged down for smooth edges, then encoded as a 1024×1024 PNG by hand (zlib deflate plus a small CRC32) and validated against the contest gate (whole PNG, 1024×1024, at most 1 MiB) before being written to `entry.png` in `MAKEFUN_OUTPUT_DIR` when set, otherwise beside the program.

Run it with:

```sh
node main.ts
```

make.fun referral: j8zsssgk
