# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-22 · No work from 14:00 to 18:00 (owner local time); owner explicitly asked to pause all automatic retries, releases and deploys in that window and resume only after 18:00. — owner's words: "下午两点到六点不要工作。 晚上六点以后你再开始工作" — why: Owner set quiet hours today; automation must pause 14:00–18:00 and resume after 18:00 [seen 2×] (from dijiang:turn_ad1c698d309e4d788c22)

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
_(none yet)_

## Lessons
- 2027-01-01 · search_copy_changed compares content/*.json body prose (sections/faq) against the frozen approved copy in .shipsite/plan/copy/copy-freeze.md (read-only); it tolerates small divergences (metadata fields like ctas/primary_ — why: Run on /16-character-password-generator/: build check failed with "search_copy_changed … restore approved prose" even though title/description/h1/heroText/ctas were byte-identical to the previously passed version — the flagged delta was exactly the task-ordere (from run_f6a45cb1-aea)
- 2026-12-30 · finish 会被损坏的任务列表写法拦下（如带 「>[x]」 前缀的行）；任务列表每行用 [ ]/[x]/[>]/[-] 开头，收尾前先重建再 finish。 — why: 本站设计阶段连续两个回合 finish 报 "not finished: 3 items still open"，实际工作均已完成，仅 todo 行写法损坏。 (from run_d5a55f14-aef-design)
- 2026-12-22 · add_page_link_missing floor: a link to a new page inside another page's nav, footer or Closing band does not count as that page's own internal link; the link must sit in the page's body copy (a sentence in its own conten — why: On /how-it-works/ launch, /passphrase-generator/ had href="/how-it-works/" 3× (nav, footer, closing band) yet the floor still failed; adding the link to a body paragraph of content/passphrase-generator.json cleared it immediately. (from run_22e33b7b-564)
- 2026-12-21 · Long copy in content/*.json already describes the real tools (verified against lib/ui-strings.ts labels/limits); keep it accurate by direct edits — no write_long_copy rewrite pass. — why: The copy agent wrote content from tool-specs.json and this run verified every label, limit and figure matches the built tools (Type Password/PIN, Length 4–100, Words 3–10, 7,776-word EFF list, 12.9 bits/word, bands 28/36/60/90); site.example schema URLs are re (from run_696e1287-a2d)
- 2026-12-21 · 密码生成器站（slab-verdict 方向）：结果必须包在 <code> 里才被 taste 检查器当作 literal code，等宽字体不得用于普通读数；强调色用 #0c7c55 保证白字 4.5:1。 — why: render_draft 实测：IBM Plex Mono 用于滑轨读数被 [design-tell:mono] 阻断；#0e8a5e 上白字只有 4.3:1。 (from run_241952e5-75a-design)
