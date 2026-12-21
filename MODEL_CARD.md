# Catch up | Model card

**Question** — When a fan comes back after an over, what are people talking about?

The input is up to 50 recent posts after the chat client removes muted authors and applies the viewer’s stream delay. The [model](src/lens.js) trains in memory from 50 hand-written English examples, ten per class. No account information, match telemetry or fan logs are required. No hosted inference or API keys.

## How one line becomes a topic

1. Lowercase the text, preserve words, numbers, selected emoji and punctuation. Drop unseen tokens and repeated tokens at inference so spamming one word does not multiply its effect.
2. Estimate a multinomial naive Bayes likelihood with add-one smoothing and equal class priors. Sum the log likelihoods of known tokens.
3. Abstain if no words are known or the two leading scores differ by less than 0.5 log units. This is a heuristic margin, not a calibrated probability.
4. Deduplicate exact repeats ignoring case and surrounding whitespace. Hide the general conversation bucket. Rank topics by count and quote the highest-margin original post in each. Counts measure distinct lines, not unique people.

A quoted prediction remains an opinion. Never use these labels for moderation, official scores, player evaluation or betting. A tiny vocabulary misses sarcasm, slang and mixed-language chat. One familiar token can dominate an otherwise unfamiliar sentence. Neither the margin nor the choice of examples has been validated on real fan traffic.

## Evaluation design

Run `node tools/evaluate.mjs` manually to print a confusion matrix, coverage, overall accuracy and accuracy on accepted examples. The 25 separate examples are synthetic and authored for development. No metrics are claimed for this branch. Before comparing models, freeze an independent set of consented, anonymized conversations grouped by match. Report performance by language and show abstentions alongside accuracy. A future classifier can be passed to `summarize(rows, predict)` without changing message access.
