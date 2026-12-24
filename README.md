# ScreenLog · CA5

**Software Testing · 810102501 and 810102423**

[Project report](PROJECT_REPORT.md) · [Architecture findings](PROJECT_REPORT.md#architecture-report) · [JavaScript and browser tests](PROJECT_REPORT.md#javascript-report) · [Test output](evidence/)

ScreenLog is a Spring Boot watchlist application. We used ArchUnit to check its structure, Jest to test JavaScript and React, and Cypress to verify the journey from registration to a saved watch status. All 43 tests passed.

## Setup

Use a JDK with a compiler (21 or newer), Node.js 22 or newer and npm. The first run downloads Maven, Java dependencies, npm packages and the Cypress binary. Linux needs the [Cypress system libraries and Xvfb](https://docs.cypress.io/app/get-started/install-cypress#Linux-Prerequisites). The Maven wrapper is included. ScreenLog uses in-memory collections, so no database or external movie service is needed.

Run all commands from the directory containing `pom.xml` and `package.json`. If extracting a ZIP on Linux or macOS strips execute permissions, run `chmod +x mvnw` first.

```sh
npm ci
npx cypress verify
```

The assignment's `npm install` also works. Use `npm ci` for a fresh install from the committed lockfile. On Windows, use `.\mvnw.cmd` in place of `./mvnw`.

## Run the suites

```sh
./mvnw test
npm run test:unit
npm run test:react
npm test
```

Maven runs four ArchUnit rules and two catalog regressions. Use `./mvnw clean test` after moving Java classes to remove stale bytecode. The two narrower npm commands select subsets of `npm test`. Add `-- --verbose` to either subset to list each case. The API tests inject Jest mocks, so these checks run without Spring Boot.

The [LoginForm snapshot](js-tests/react/__snapshots__/LoginForm.snapshot.test.jsx.snap) is already checked in. Normal runs compare against it. Only after confirming an intentional render change, run `npm run test:react -- -u`, inspect the snapshot diff and rerun `npm run test:react` without `-u`.

## Run the browser journey

Start Spring Boot in terminal 1 and wait for `Started ScreenLogApplication`.

```sh
./mvnw spring-boot:run
```

In terminal 2, from the same directory, run

```sh
npm run test:e2e
```

Cypress uses headless Electron and the real app at <http://localhost:8080>. Use `npm run test:e2e:open` for the interactive runner. Each run creates a new account. Stop Spring Boot with Ctrl+C to clear accounts, sessions and watchlists.

If 8080 is occupied, set both ports as in our Linux run. Run the first command in terminal 1 and the second in terminal 2.

```sh
SERVER_PORT=8090 ./mvnw spring-boot:run
CYPRESS_BASE_URL=http://localhost:8090 npm run test:e2e
```

To repeat the live HTTP checks on that port, run

```sh
curl -i http://localhost:8090/api/internal/catalog-size
curl -i http://localhost:8090/api/titles/arrival
curl -i http://localhost:8090/api/titles/missing
curl -fsS http://localhost:8090/catalog | grep -c 'data-cy="movie-card"'
```

Expect 14, Arrival JSON, HTTP 404 and 14 cards respectively. Only the standalone React tests use `js/react/LoginForm.jsx`. The real browser journey uses the Thymeleaf pages.

## Reproduce the original architecture failures

This optional check requires Git and a POSIX shell. It reverses the [five production changes](evidence/architecture.patch) in a temporary copy and runs only the four rules there. The working project stays intact.

```sh
baseline=$(mktemp -d)
cp -R .mvn mvnw pom.xml evidence/architecture.patch "$baseline/"
mkdir -p "$baseline/src/test/java/com/example/screenlog"
cp -R src/main "$baseline/src/"
cp -R src/test/java/com/example/screenlog/architecture "$baseline/src/test/java/com/example/screenlog/"
(cd "$baseline" && git apply --reverse architecture.patch && ./mvnw test)
```

This last command should fail all four rules. Compare the messages with the [Surefire excerpt](evidence/archunit-before.txt). The normal project should pass.
