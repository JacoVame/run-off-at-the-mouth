# Phase spec: RV31E · Esplora: closure, cycles, matrix and spectrum

Status: DONE, PR #83 (approved by the author on 2026-12-31)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-31

Source, author, 2026-12-31, verbatim (project chat; items split by phase, the whole list is in RV31A):
- «Manca la chiusura transitiva del grafo e il numero di cammini ciclici, se ci sono, e se possibile/senso normalizzare il grafo. Cosa dice la matrice delle adiacenze? La sua SVD? Cosa dice il vettore degli autovalori?»

Approval: APPROVED by the author on 2026-12-31, with every proposed choice («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Prepared outside the repository's own project on `main` at `6b3d998` and handed over by the author. The request behind it: «scrivi le Spec, una PR per sezione o gruppo di modifiche o fix. Tutto entro oggi, dopo aver mergiato tutte le PR aggiorna l'anteprima del sito», with more reviews to follow.

## Objective (one sentence)
The reader sees the map as a matrix and reads, in plain words with today's numbers, what its closure, cycles, singular values and eigenvalues say.

## Scope
In: `src/lib/graph/spectral.ts` (new), `src/scripts/exploreMatrix.ts` (new), a «Matrice» pane, tests.
Out (explicitly): new relations or concepts; the raw matrix in the build (it is computed in the browser from the data already in the page).

## Choices made by the agent (to confirm or change in the author's review)
| # | Choice | Why |
|---|---|---|
| RV31E-D1 | Two graphs, kept apart: all the links without direction, and only the links written by hand with their direction | On the first the closure is trivial (everything reaches everything in the same piece) and cycles abound; the second says what leads to what |
| RV31E-D2 | Normalization D^-1/2 · A · D^-1/2, on or off | It makes sense: it removes the effect of having many links, and puts the eigenvalues between -1 and 1 |
| RV31E-D3 | Eigenvectors are shown on the map, one at a time: height = size, colour = sign | An eigenvector is a value for each cube: the map is where it can be read |
| RV31E-D4 | The SVD is read on the hand-written, directed matrix (who calls, who is called) | On a symmetric matrix the singular values are the absolute eigenvalues and say nothing new; the page says so |
| RV31E-D5 | Cycles are counted exactly up to a limit of steps; past it the page says «almeno» | Their number can grow exponentially with the links |
| RV31E-D6 | **Decided by the author, 2026-12-31 («In un senso solo»).** «analogo» and «contraddice» keep the stored direction, read as «chi richiama chi» | See the notes: making them two-way turns each into a cycle |
| RV31E-D7 | **Decided by the author, 2026-12-31.** The second eigenvector cites Fiedler 1975 only; the page says neither «piega principale» nor «tre blocchi» | No source read supports the two phrases; Fiedler 1973 is about the eigenvalue |
| RV31E-D8 | **Decided by the author, 2026-12-31.** The simple cycles cite Blanuša, Atasu and Ienne 2023 (arXiv:2301.01068) in place of Johnson 1975, as «algoritmo di Johnson, descritto in Blanuša, Atasu e Ienne» | Johnson 1975 is behind a paywall and was not read; the article is free and describes the algorithm the code runs |

## Implementation notes (computed on `main` 6b3d998, 2026-12-31; `docs/spec/reference/RV31E-numbers.py`)
The answers to the author's questions, with today's numbers. They are the expected values for a check of the code, **not** text for the page: the page writes them from its own computation.

| Question | Today | What it says, and what it does not |
|---|---|---|
| Closure, all links | one piece of 16: every pair is connected, 120 of 120 | Trivial: nothing to draw |
| Closure, hand-written links with direction | 15 direct pairs, 22 reachable | 7 pairs are linked only through others |
| Cycles with direction | 0 | The hand-written links never come back to where they started |
| Cycles without direction | 23 independent (38 − 16 + 1), 39 triangles, 20,032 simple cycles | 23 is the number to show first; the last one grows exponentially and is a curiosity |
| Eigenvalues of A (strength = 1 ÷ distance) | 2.713, 1.682, 0.937 … −1.638 | The first is the weight of the best connected core; alone it has no unit a reader can use |
| Eigenvalues, normalized | 1, 0.751, 0.560, 0.201 … −0.776 | A single 1 = one piece; no −1 = the map is not two-sided (it has triangles) |
| Second eigenvector, normalized | on one side the technical articles («Il bottone dell'ascensore», «Lo stesso fiume», «Chi aspetta chi», «Il test…», «Legami…»), on the other «La carta senza margine» and its three concepts | The signs split the map in two parts, each in one piece (Fiedler 1975) |
| Singular values of the hand-written matrix | 1.575, 0.852, 0.749, 0.357, 0.333, 0.222; rank 6; the first three hold 93 % of the squares | Who calls: «La carta senza margine» (0.96). Who is called: its three concepts (0.41 each), today because they have a single, close link |

- **Direction (RV31E-D6, decided).** `buildEdges()` marks every hand-written link as directed, also «analogo» and «contraddice», which read the same both ways. As stored, direction means «the later text names the earlier one». It stays so: `buildEdges()` does not change, and the numbers above hold.
- Normalization with isolated cubes: their row stays at zero (no division by zero).
- Symmetric eigenproblem: cyclic Jacobi is enough for a map this size and needs no library. SVD of the directed matrix: from the eigenvectors of MᵀM, or one-sided Jacobi (better for small values).
- An eigenvector is defined up to its sign, and up to a rotation when eigenvalues are equal (today 0 comes three times): fix the sign (largest component positive) and say on the page that equal eigenvalues have no vector of their own.
- Compute only when the pane opens; 100 ms at CPU × 6 is the budget of EX2-3.
- Sources to cite in «Come è calcolato», to be retrieved in the session (rule 8): Warshall 1962 (closure), Blanuša, Atasu and Ienne 2023, arXiv:2301.01068 (simple cycles, Johnson's algorithm), Fiedler 1975 (second eigenvector), Kleinberg 1999 (hubs and authorities), Chung 1997 (normalized matrix).

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV31E-1 | Eigenvalues and eigenvectors: A·v = λ·v within 1e-8 on random matrices and on graphs with a known spectrum (path, cycle, complete, star) | `tests/spectral.test.ts` | PASS | 2026-12-31, `node --test tests/spectral.test.ts`: 8 of 8 pass. 180 random symmetric matrices (dense, sparse, normalized), sizes 1 to 24; path, cycle, complete and star at n = 3, 4, 7, 12 against the closed formulas |
| RV31E-2 | SVD: U·Σ·Vᵀ gives the matrix back within 1e-8, singular values in decreasing order | `tests/spectral.test.ts` | PASS | Same run: 60 rounds of random m × n, sparse directed and rank 1 matrices; left and right vectors orthonormal; the zero matrix and the empty one |
| RV31E-3 | Closure equal to a visit from each node on random directed graphs; cycles equal to brute force; independent cycles = links − cubes + pieces | `tests/spectral.test.ts` | PASS | Same run: closure against a visit on 80 random directed graphs; cycles against brute force on 120 directed and 120 undirected graphs up to 7 cubes; independent cycles against a union-find count; past the limit `exact` is false and the count is a lower bound |
| RV31E-4 | The matrix on the page has one row and one column per cube, each cell names its pair, and choosing one lights the link on the map | `rv31e.spec.ts` | PASS | CI 52947017884 on f234d16; `rv31e.spec.ts` RV31E-4: 16 × 16 cells in both matrices, each named and compared with the data; every hand-written link and one in nine of the others lights exactly its own link; a pair with no link lights the way between them |
| RV31E-5 | Every sentence with a number is written from the computed value, and changes with the experiments of «Prova» | `rv31e.spec.ts` | PASS | CI 52947017884 on f234d16; `rv31e.spec.ts` RV31E-5: every number compared with one computed in the test, on today's map, without the tags in common, and with «cita» at distance 8 |
| RV31E-6 | Esplora stays within 40 KB gzip of JavaScript | `check-dist.mjs` | PASS | `check-dist.mjs`: 34.40 KB gzip, the largest page (30.25 before this phase) |
| RV31E-7 | Works from the keyboard, with a text equivalent; no axe violation, 3 themes, 390 and 1280 px | `rv31e.spec.ts` | PASS | CI 52947017884 on f234d16; `rv31e.spec.ts` RV31E-7: arrows, Home, End, Enter, the two selects; axe with a pair and with an eigenvector, 3 themes, 390 and 1280 px, no violation; no sideways scroll; controls at least 44 px high |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-31: RV31E-D6: the author, on the direction of «analogo» and «contraddice»: «In un senso solo».
- 2026-12-31 (part 1): every number in the notes is reproduced, by `RV31E-numbers.py` on today's build and by `src/lib/graph/spectral.ts` on the same map, frozen in `tests/fixtures/rv31e-map.json`. No difference found.
- 2026-12-31 (part 1): the note «a single 1 = one piece» holds only without isolated cubes. An isolated cube keeps a row of zeros, so it adds an eigenvalue 0 and not a 1: the 1s count the pieces with at least one link. Today there are none, but «Prova» can isolate a cube: the page must take the pieces from `pieces()`, not from the 1s.
- 2026-12-31 (part 1): cost of the whole calculation in one go, in Chromium at CPU × 6, first run on a new page, no drawing. Today's map (16 cubes, 38 links), two batches of 7 runs: medians 81 and 92 ms, worst 98 and 105 ms. The 100 ms budget is met by the median but NOT by every run (3 of 14 over). The simple cycles are the largest share (about 40 ms, mostly cold code: 3 ms unthrottled once warm). A random map of 150 cubes and 371 links: median 1.07 s, of which 0.74 s for the two spectra and 0.15 s for the SVD. For part 2: draw the matrix first, compute only the spectrum that is shown (normalized or not), and count the simple cycles in a later task; well before 150 cubes the pane needs a worker.
- 2026-12-31 (part 1): the simple cycles stop at 500,000 steps (one step = one link looked at). Today's map takes 264,088, so it is exact; the number grows fast with the links, and «almeno» will appear after a few more essays.
- 2026-12-31 (part 1): sources (rule 8). NONE of the five was read: the session's network refuses www.dml.cz (Fiedler 1973), pi.math.cornell.edu (Kleinberg 1999), mathweb.ucsd.edu (Chung 1997), dl.acm.org (Warshall 1962) and epubs.siam.org (Johnson 1975). Only search results with their bibliographic data were seen. «Come è calcolato» must not cite them until they are read, so part 2 needs those hosts allowed or the texts from the author.
- 2026-12-31 (part 1, second attempt on the sources, after the author allowed the five hosts). One read, four still closed:

  | Source | Outcome | Address, and what happened |
  |---|---|---|
  | Fiedler 1973 | READ IN FULL (pp. 298–305) | https://www.dml.cz/bitstream/handle/10338.dmlcz/101168/CzechMathJ_23-1973-2_11.pdf |
  | Kleinberg 1999 | NOT REACHABLE | https://pi.math.cornell.edu/~levine/4740/kleinberg.pdf redirects to `lionellevine.github.io`, not allowed |
  | Chung 1997, ch. 1 | NOT REACHABLE | https://mathweb.ucsd.edu/~fan/research/cb/ch1.pdf redirects to `fanchung.ucsd.edu`, not allowed |
  | Warshall 1962 | NOT REACHABLE | https://dl.acm.org/doi/10.1145/321105.321107 answers 403 with a bot check; stopped there, no abstract seen |
  | Johnson 1975 | NOT REACHABLE | https://epubs.siam.org/doi/10.1137/0204007 answers 403 with a bot check; stopped there, no abstract seen |

- 2026-12-31 (part 1): Fiedler 1973 does NOT support what the notes cite it for («second eigenvector»). It studies the second smallest eigenVALUE of the matrix with the valencies on the diagonal and −1 for each link, on graphs without weights: it names it «algebraic connectivity» and says it is zero if and only if the graph is not connected (p. 298). It does not read the eigenvector as a fold or a split of the graph, and it treats neither weights nor the normalized matrix. The page may cite it for connectedness, on that matrix; the map's «main fold» needs another source, to be chosen by the author.
- 2026-12-31 (part 1): Fiedler 1975, «A property of eigenvectors of nonnegative symmetric matrices and its application to graph theory», Czechoslovak Mathematical Journal 25 (100), No. 4, pp. 619–633. READ IN FULL (a scan) at https://www.dml.cz/bitstream/handle/10338.dmlcz/101357/CzechMathJ_25-1975-4_12.pdf. Not in the spec's list of sources: adding it, or putting it in place of Fiedler 1973, is the author's decision.
  - Split by the signs: YES. Corollary (3,6), p. 626: on a connected graph, if no value is zero, the links between a positive and a negative cube form a cut, and each of the two sides is connected.
  - Weights: YES, a positive number on each link (p. 624).
  - Normalized matrix: never named; the graph part uses the matrix «valencies minus links», with weights. But Corollary (2,3), p. 623, holds for the second largest eigenvalue of ANY nonnegative, irreducible, symmetric matrix. Ours, A or D^-1/2 · A · D^-1/2, is one whenever the map is in one piece. This last step is our deduction, not a sentence of the paper.
  - NOT supported: that this split is the «main» one, the best one or the weakest point of the map; and that a drop in the eigenvalues suggests a number of blocks. Theorem (3,8), p. 627, says that any cut with two connected sides can come out of some choice of weights: the split depends on the distances we chose.
  - Sentence it honestly supports, for the author to word: «I segni del secondo autovettore dividono la mappa in due parti, e ciascuna resta unita al suo interno». Conditions: the map is in one piece; a cube at zero belongs to neither side; with equal eigenvalues the split is not unique.
  - Checked with `spectral.ts`: today's map splits 10 and 6 (normalized) or 11 and 5 (not normalized), each side in one piece and no cube at zero; on 500 random connected weighted graphs, both matrices, no exception.
- 2026-12-31: RV31E-D7: the author, on the sources and the two phrases: «Solo Fiedler 1975, e togli «piega principale» e «tre blocchi»». The notes above are changed to match: the source is Fiedler 1975 and no longer 1973, and the two phrases («the map's main fold», «about three blocks») are out.
- 2026-12-31 (part 1, third attempt; the author allowed `lionellevine.github.io` and `fanchung.ucsd.edu`):
  - Chung, «Spectral Graph Theory», chapter 1: READ IN PART (sections 1.1 and 1.2, section 1.3 up to Lemma 1.8, the definitions of 1.4) at https://fanchung.ucsd.edu/research/cb/ch1.pdf, where https://mathweb.ucsd.edu/~fan/research/cb/ch1.pdf redirects. It is the copy on the author's site; not compared with the 1997 print.
  - Chung SUPPORTS: the normalization by the square roots of the two degrees, also with weights (pp. 2 and 12); one piece for each zero of the normalized Laplacian (Lemma 1.7 iv); its eigenvalues between 0 and 2, with 2 if and only if a piece with links is two-sided (Lemma 1.7 v).
  - Chung's matrix is NOT ours: it is the identity minus ours, and the book writes this equality only without isolated cubes (p. 3). There, its 0 is our 1 and its 2 is our −1, which gives the reading in the notes. With an isolated cube the two differ: Chung's count of pieces includes it, our count of 1s does not. The page must say «matrice normalizzata», not «Laplaciano».
  - Kleinberg 1999: STILL NOT READ. https://lionellevine.github.io/4740/kleinberg.pdf, where the Cornell address redirects, answers 404: that copy is gone.
- 2026-12-31 (part 1, fourth attempt; the author allowed `www.di.ens.fr`): Kleinberg, «Authoritative Sources in a Hyperlinked Environment»: READ IN PART (abstract, the definitions and theorems of section 3, the opening of section 6, the paragraph on spectral partitioning in section 5) at https://www.di.ens.fr/~busic/mar/ref/auth.pdf. It is the author's 34-page manuscript, which names the 1998 conference paper as a preliminary version; not compared with the text printed in the Journal of the ACM in 1999. Page numbers below are the manuscript's.
  - SUPPORTS the use in the notes: a good hub points to many good authorities and a good authority is pointed to by many good hubs (p. 8); the two lists of weights are the principal eigenvectors of A·Aᵀ and Aᵀ·A, with A the directed matrix (Theorem 3.2, p. 11).
  - OUR DEDUCTIONS, not sentences of the paper: those two vectors are the first left and right singular vectors (it never speaks of singular values); and the same holds with strengths, while its matrix has only 0 and 1.
  - CONDITION: the first eigenvalue must be strictly larger than the second (assumption †, p. 10). Today it is (singular values 1.575 and 0.852). «Prova» can make them equal: then the page must not name a first caller, see `repeated()`.
  - NOT supported: reading the weights as the worth of an essay. The paper is about search results on the web. The page keeps to «chi richiama» and «chi è richiamato», without «autorevole».
  - Sentence it honestly supports, for the author to word: «Richiama di più chi rimanda a testi molto richiamati; è più richiamato chi riceve rimandi da testi che richiamano molto».
- 2026-12-31 (part 1): state of the sources. Can be cited: Fiedler 1975, Chung (chapter 1), Kleinberg. Cannot, until the author supplies the texts: Warshall 1962 and Johnson 1975; without them the page explains closure and cycles with no citation.
- 2026-12-31 (part 1): correction to the Kleinberg finding: «it never speaks of singular values» is wrong. The paper names the singular value decomposition once, in the conclusions, about other authors' work on large matrices, and does not link it to hubs and authorities. That link stays our deduction.
- 2026-12-31 (part 1): Warshall, «A Theorem on Boolean Matrices», Journal of the ACM 9 (1), 1962, pp. 11–12: READ IN FULL, from the PDF the author supplied (not in the repository; address: https://dl.acm.org/doi/10.1145/321105.321107).
  - SUPPORTS the use in the notes: the theorem (p. 11) builds the matrix that says, for each pair, whether there is a direct link or a chain of links. Its step 2 is the loop of `closure()`. The diagonal counts too: a cube reaches itself only through a chain that comes back, as in our code.
  - The paper never says «transitive closure» nor «graph»: it speaks of matrices of 0 and 1, used for «program topology». The name is ours.
  - NOT to be cited for speed: it says the time grows «slightly faster than the square» of the size; the page makes no claim on this.
- 2026-12-31 (part 1): Johnson 1975 is behind a paywall, says the author, who asks for an alternative.
- 2026-12-31 (part 1; the author allowed `arxiv.org`): alternative found for Johnson 1975: J. Blanuša, K. Atasu, P. Ienne, «Fast Parallel Algorithms for Enumeration of Simple, Temporal, and Hop-Constrained Cycles», arXiv:2301.01068v3, 17 July 2023, free to read at https://arxiv.org/pdf/2301.01068. READ IN PART (abstract, introduction, section 2 on simple cycles, sections 3.1 and 3.4).
  - SUPPORTS: the definition of a simple cycle (no cube twice except first and last); Johnson's algorithm as `simpleCycles()` runs it, with cubes blocked until one ahead of them is free again (section 3.4, p. 7); that the cycles can be far more than the cubes (introduction).
  - NOT supported, ours: the undirected count (the paper is about directed graphs) and the limit of steps with «almeno». Both are checked against brute force in the tests.
  - It is a second-hand description: the page may say «algoritmo di Johnson, descritto in Blanuša, Atasu e Ienne», and must not cite Johnson 1975 as read. Putting it in place of Johnson in the spec's list is the author's decision.
- 2026-12-31: RV31E-D8: the author, on the source for the cycles: «Sì, cita l'articolo di arXiv al posto di Johnson». The list of sources in the notes is changed to match.
- 2026-12-31 (part 1): final state of the sources for «Come è calcolato», all read as far as the use needs: Warshall 1962 (closure), Blanuša, Atasu and Ienne 2023 (simple cycles), Fiedler 1975 (second eigenvector), Kleinberg (who calls, who is called), Chung chapter 1 (normalized matrix). None is missing.
- 2026-12-31 (part 2): RV31D is in `main` (PR #80), `main` merged into this branch. The pane sits between «Cammini» and «Prova». A pair or an eigenvector takes the map; «Cammino», a pressed cube, a lever, an experiment or «Vista d'insieme» take it back. The pair uses the looks of start, path and arrival of RV31D-3.
- 2026-12-31 (RV31E-F1): the closure is drawn in the matrix of the hand-written links: an empty square = reached only through other cubes (7 today). On all the links it is trivial and stays a sentence.
- 2026-12-31 (RV31E-F2): cells are smaller than 24 px, so that 16 cubes fit the pane at 390 px. The same choice is offered by two selects at least 44 px high (WCAG 2.5.8, equivalent control). With more cubes the matrix scrolls sideways.
- 2026-12-31 (RV31E-F3): without the tags in common the map falls in two pieces and its smallest normalized eigenvalue is −1: a piece is two-sided. Found by RV31E-5; the page says so.
- 2026-12-31 (RV31E-F4): the Italian copy of the pane and of «Come è calcolato» is a proposal, to be approved by the author in the pull request.
- 2026-12-31: the whole Italian copy is shown to the author in the session's chat; not yet approved. As the coordinating session reports, the merge at CI green does not wait for it: corrections go in before the merge or in a small pull request after it.
- 2026-12-31 (RV31E-F5): opening the pane at CPU x6, in this container (slower than the CI runner), 7 runs: the first task took 112 to 170 ms (median 123). Closure and cycles moved to their own task, and the links are looked up by pair: 86 to 152 ms (median 93), of which 27 to 55 are the change of pane itself. The other tasks take 50 to 82 ms each and all the numbers are there in 0.3 to 0.45 s. The 100 ms of EX2-3 are met by the median, not by every run.
- 2026-12-31: full local visual suite on 19ec209: 397 passed, 31 failed, 2 skipped. The 31 are image comparisons on other pages (colophon, home, essays, 404, «Chi sono»), whose references come from the CI runner. Those of Esplora pass.
- 2026-12-31 (RV31E-F6): the colophon said that the build computes the measures of the map once; those of the matrix are computed only in the browser. The author approves the Italian copy of the pane and of «Come è calcolato», and the corrected sentence of the colophon («Approvo i testi, e correggi così la frase del colophon»).
- 2026-12-31: the corrected sentence is in the full-page references of the colophon (390 and 1280 px, 3 themes): an intended visual change, references regenerated on the CI runner.
- 2026-12-31: CI. 52945857590 (19ec209): 428 visual tests passed, one frame-rate test failed: F4c-50, two-finger twist, 47.0 fps (wanted 45) but 40 moves sent in 2 s (wanted more than 40). A slow runner, the case of RV31D-F7: work per frame, two builds interleaved, median of 9: 7.35 ms here and 7.32 on `main` in the twist, 3.64 and 3.74 in the flight. The next two runs are green: 52946407051 (935d46f, 59 moves) and 52947017884 (f234d16, 58 moves), 436 visual and 18 frame-rate tests each.
- 2026-12-31: with RV31E-F4 and the lines above on the copy: the author approved it on 2026-12-31, also in the coordinating session («Approvo i testi della Matrice, unisci la #83 a CI verde»).
- 2027-01-01 (RV31E-F7): with 14 essays (17 cubes, 45 links) the walks that pass through no cube twice are 142,854 and take more than the 500,000 steps of `CYCLE_STEPS`, so the page says «almeno», as decided in RV31E-D5. RV31E-5 asked for an exact count: it now checks that «almeno» is there only past the limit, and that the stopped count is above zero and below the whole one. Where it stops depends on the order of the cubes (32,013 on the page, 35,229 in the order of the test). Limit unchanged: a whole count takes about 30 ms in Node here, so raising it is possible, but it is the author's choice.
