# ECHO: the listener decides the format

**Owner:** Marshall
**Status:** raw

## The 2026 problem
When an expert explains something, a lot gets lost. A professor gives one spoken explanation to 300 different minds: some need a picture, some a simpler analogy, some another language. Visuals take too long to prepare, so the spontaneous explanations, the ones that answer students' questions, never get one. Scientific papers have the same problem in writing: they are written for reviewers, not for the people who need to understand them.

## The 2036 vision
The speaker no longer chooses the format; the listener does. The professor just talks. Each student receives the same idea as an animation, a simpler analogy, or in their own language, generated live. Papers are no longer PDFs; you talk to them and watch them explain themselves.

Pitch line: "In 2026 we still sent everyone the same words and hoped they'd understand."

This is not one AI feature added to lectures. It changes who decides how a message looks: from the sender to the receiver.

## Proof of concept for today
- One person speaks a short explanation, for example "a signal is a sum of waves".
- Speech to text with ElevenLabs Scribe (live).
- Claude extracts the concept and produces two versions side by side: a beginner view (analogy plus diagram) and an expert view, or German and English.
- Diagrams as Mermaid/SVG or simple animations; ElevenLabs voices the personalised version.
- Extension: upload a paper and ask "show me what figure 3 means".

## Already exists?
- NotebookLM audio/video overviews: turns papers into podcasts or slide videos, after the fact, the same for everyone.
- Napkin.ai: typed text to diagrams, not live and not from speech.
- SciSpace, Explainpaper: explain papers in text chat, not visuals.

Ours is different because it is live, follows what the speaker is saying, and gives each listener their own version.

## Sources
- https://notebooklm.google
- https://www.napkin.ai
- https://typeset.io
