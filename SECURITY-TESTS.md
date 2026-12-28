# Security test catalog

Every security property of this library has a category, and every category has tests. This file says where the tests are, how they run, and the rules that keep them meaningful.

## Running the tests

```bash
git submodule update --init security-tests   # once; needs access to the private repository

yarn test:security                                    # every security test
node scripts/security-tests.mjs -- -t 'ATK-CONVERT'   # with Jest arguments
```

### Where the tests are

The security tests are not in this repository. They live in a private one (`agentfront/mcp-from-openapi-security-tests`), included here as the git submodule `security-tests`, so that a document or an input written to get past a check is not public: not before the fix it tests is released, and not afterwards as a collection.

`jest.security.config.js` runs them. `yarn test` runs the public unit tests only, with or without the submodule, and the coverage gate counts those alone. Without the submodule `yarn test:security` says that it is missing and exits with 2.

What stays in this repository are the functional tests, which hold no attempt: what an option does, what a limit answers.

### CI

CI runs the security tests for every push to a protected branch and for every pull request from a branch of this repository (job "Security Tests" in `.github/workflows/push.yml`). The job checks the submodule out at the commit this repository pins, with the secret `SECURITY_TESTS_TOKEN`, a token that can only read that repository. Pull requests from forks and from Dependabot do not have the secret and do not run the job; without the secret the job fails rather than skipping.

The logs of that CI are public, so the job runs the tests with `--summary` (`scripts/security-tests.mjs`): Jest runs as a child process whose output is discarded, and what is printed is a count. No test name, no document, no value and no path reaches the log, and the job uploads no report. A failure is reproduced locally with `yarn test:security`.

## How the tests are organised

A document is not trusted; the program that calls the library is. Test names carry a category code, `ATK-<CODE>-NN`, with the weakness class in the suite title.

| Layer | What it guarantees | Where |
| --- | --- | --- |
| 1. Reading | A version, an operation, a parameter or a reference is read from own properties, and any value in its place gives an answer, not an exception. | `src/versions.ts`, `src/operations.ts`, `src/parameters.ts`, `src/schema-references.ts` |
| 2. Converting | A Swagger 2.0 document is converted within a budget that counts every value created, also those that objects of the document share. | `src/upgrade-v2.ts` |
| 3. Findings | What is found is counted before it is written down, and the text of a document reaches a finding bounded and escaped. | `src/diagnostics.ts` |

The categories, with the layer that owns each one and what its tests hold it to:

| Category | Layer | What holds |
| --- | --- | --- |
| `ATK-READ` | 1 | References, versions and response keys are read as the specification says, and any value gets an answer. |
| `ATK-CONVERT` | 2 | Converting a Swagger 2.0 document stays within a budget that counts all it creates, whatever its objects share. |
| `ATK-ESCAPE` | 3 | Text of a document in a finding shows every character it holds, and none that a terminal obeys. |

## Rules for changing the library

1. **A fix comes with its test.** Write the test first and watch it fail against the unfixed code, then fix. A test that passes before the fix is not testing the fix.
2. **Test the layer that owns the property.** A limit in one exported function is not a limit in another: assert the property on every entry point that does the work.
3. **Put the test in its category.** A new class of weakness gets a new `ATK-<CODE>` and a row in the table above.
4. **Prefer invariants to exploits.** A test that states what a secure library answers keeps working as a regression test after the particular path is closed.
5. **Cover the breadth, not the one spelling that was reported:** every version, every format and every entry point the invariant applies to.
6. **A test that holds an attempt goes to the submodule,** never to `src/` or `e2e/`. Commit there first, then move the submodule entry in the same pull request as the change it tests (`git add security-tests`). Nothing from the submodule is quoted in a public place.
7. **An invariant that does not hold yet is still a test.** It runs as an expected failure and reports itself the moment it starts passing. Which invariants are open is recorded in the private repository, not here.
