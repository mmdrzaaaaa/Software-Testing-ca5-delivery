# CA5 · Testing ScreenLog

**Software Testing · 810102501 and 810102423**

[Architecture report (§1.3)](#architecture-report) · [JavaScript report (§2.5)](#javascript-report) · [Run instructions](README.md)

## 1. Project overview

We fixed four architecture violations in ScreenLog and verified that a user can register, search for Arrival and save it as completed. **All 43 distinct tests passed**, including a reload that confirmed the saved status.

## 2. Assignment requirements

CA5 asks us to enforce the Java architecture while preserving behavior, test JavaScript in isolation, check a React form and its snapshot, and exercise the live application in a browser.

## 3. Relevant course materials

| Lecture | How we applied it |
| --- | --- |
| 19 · Architecture testing, slides 13–22 and 27 | Import production bytecode, constrain layer access and check field injection. |
| 20 · Web applications, slides 6–8, 14–17 and 24 | Check the HTTP response, session transitions and rendered UI together. |
| 21 · Test databases, slides 2–3 and 8–9 | Use the in-memory repositories and isolate each run with a unique account to avoid shared fixture conflicts. |
| 22 · JavaScript frameworks, slides 5–9 and 13 | Await mock responses, simulate user actions, compare render output and drive the live site. |

## 4. Approach and design

ArchUnit checks compiled dependencies. We paired those rules with behavior tests because a structurally valid refactor could still return a wrong count. Jest isolates the client functions and standalone React fixture. Cypress exercises the actual Thymeleaf pages, Spring session and in-memory repositories.

## 5. Implementation

The [production diff](evidence/architecture.patch) covers five Java files. We kept the templates, JavaScript and React fixture unchanged. The [POM](pom.xml) pins JUnit Jupiter 5.14.5 to meet CA5's JUnit 5 requirement because Spring Boot selected 6.1.3 by default.

## 6. How to run

With JDK 21+, Node.js 22+ and npm, run `npm ci`, `./mvnw test` and `npm test` from the project root. Start `./mvnw spring-boot:run`, then run `npm run test:e2e` in another terminal. The [README](README.md) includes setup, focused suites and baseline reproduction.

## 7. Validation method

We ran the same four rules before and after the fixes, rebuilt after moving classes, and repeated the npm suites after a clean install. We used Linux, Temurin 26 targeting Java 21, Maven 3.10.2, ArchUnit 1.5.1, Node 24.19.0, Jest 29.7.0 and Cypress 16.5.1 with headless Electron 150.

## 8. Results

### Architecture report

**CA5 §1.3 · [Four original failures](evidence/archunit-before.txt) → [Four rules and two regressions passed](evidence/maven.txt)**

[ArchitectureTest](src/test/java/com/example/screenlog/architecture/ArchitectureTest.java) imports production classes under `com.example.screenlog` and excludes test classes. The layer rule considers dependencies between the four defined layers.

| Rule and purpose | Evidence from the original code | Change |
| --- | --- | --- |
| **Layer direction** keeps persistence details out of HTTP handlers. Controllers may use services and domain types. Services may use repositories and domain types. Repositories may use domain types. Domain has no outgoing dependency on the other layers, and no lower layer may use controllers. | ArchUnit reported three references from `CatalogController` to `MediaTitleRepository`. Its constructor took the repository, its field held it and `catalog()` called `findAll()` at line 38. | We removed all three references. [CatalogService.catalogSize()](src/main/java/com/example/screenlog/service/CatalogService.java) now returns the full collection size. [CatalogController](src/main/java/com/example/screenlog/web/controller/CatalogController.java) passes that value to the model independently of the search results. |
| **Repository names** make storage classes and interfaces easy to identify. Every type in `..repository..` must end in `Repository`. | `InMemoryMediaTitleStore` ended in `Store`. | We renamed its file, class and constructor to [InMemoryMediaTitleRepository](src/main/java/com/example/screenlog/repository/InMemoryMediaTitleRepository.java). The interface, seed data, sorting and lookup stayed intact. |
| **Controller location** keeps HTTP endpoints together. Both `@Controller` and `@RestController` belong under `web.controller`. | The REST endpoint in `CatalogMetricsController` was in `service`. Package-based layer checks alone would treat it as a service. | We moved [CatalogMetricsController](src/main/java/com/example/screenlog/web/controller/CatalogMetricsController.java) to `web.controller`, kept the GET mapping and reused the same count method. |
| **Service injection** makes required dependencies explicit when constructing an object. The rule forbids `@Autowired` on service fields. | `FeaturedTitlesService.mediaTitleRepository` relied on Spring populating a field after construction. | [FeaturedTitlesService](src/main/java/com/example/screenlog/service/FeaturedTitlesService.java) now takes the repository in its only constructor and stores it in a final field. |

[CatalogRegressionTest](src/test/java/com/example/screenlog/CatalogRegressionTest.java) found one result for Arrival while the catalog model and metrics controller still reported 14 titles. It also checked the featured titles in order, Arrival, Breaking Bad and Dark. The [live HTTP checks](evidence/http.txt) confirmed that `GET /api/internal/catalog-size` returned 200 and 14, matching the catalog's 14 cards.

### JavaScript report

**CA5 §2.5 · [36 Jest cases passed](evidence/jest.txt) · [One Cypress journey passed](evidence/cypress.txt)**

#### 1. Jest unit tests

[Validation](js-tests/unit/validation.test.js) covers 20 cases. We accepted ordinary and whitespace-padded addresses and rejected malformed, blank and non-string values. For registration we held the name and email constant while changing the password from seven to eight characters. Seven yielded only the length error. Eight yielded a valid result with no errors. We also checked a blank name, malformed email, missing fields, an empty object, an absent form and wrong field types. Comparing the complete error list detects a validator that stops after the first error or blames a valid field.

[Title API](js-tests/unit/title-api.test.js) covers 10 cases. Each test passes a fresh `jest.fn()` into the helper's fetch parameter. For a successful request, the mock returns a response with its own JSON reader. We awaited the result, checked one request to `/api/titles/arrival` with `Accept: application/json` and checked that the body was read once. The ID `a/b ?#%` must become `a%2Fb%20%3F%23%25` in a single path segment.

HTTP 404 produces “Title not found.” and 500 produces “Could not load title details.” Neither response should be parsed as a successful title. A rejected fetch propagates its original error. Empty strings, null, undefined, numeric and object IDs fail before any request. These checks isolate the client from network availability. The [unit run](evidence/unit.txt) lists each result.

#### 2. React Testing Library and userEvent

[LoginForm tests](js-tests/react/LoginForm.test.jsx) find the email textbox and Log in button by accessible role and name, and the password field by its label. We checked visibility, input types and empty initial values. Using `userEvent.setup()`, we awaited typing, checked both displayed values, then clicked Log in. The callback stayed silent during typing and received one credentials object on submission, including the password's trailing space. With either field empty or both empty, the call count stayed at zero. These cases distinguish an incorrect payload from a missing submission guard.

#### 3. Jest snapshot

[Open the generated snapshot](js-tests/react/__snapshots__/LoginForm.snapshot.test.jsx.snap) · [Generation log](evidence/snapshot-generation.txt) · [Comparison run](evidence/react.txt)

The [snapshot test](js-tests/react/LoginForm.snapshot.test.jsx) renders the initial form with `react-test-renderer`, serializes it with `toJSON()` and calls `toMatchSnapshot()`. Jest wrote one snapshot with `npm run test:react -- -u`. We inspected the form label, linked inputs, autocomplete hints, empty values and submit button. The normal React and full Jest runs matched it without updates. A future mismatch calls for reviewing the markup diff before accepting a new baseline. A matching tree alone cannot establish that the callback works.

#### 4. Cypress journey

Our [spec](cypress/e2e/screenlog.cy.js) uses the supplied `data-cy` controls, scopes actions by title ID and uses stable element IDs for detail fields without test attributes. We observed the real request with `cy.intercept` and waited for its response. No API stub or fixed sleep was needed.

| Step | Observed on the passing run |
| --- | --- |
| Register | A UUID-based email created a fresh account and the welcome message appeared on the catalog. |
| Log out and back in | Logout returned to login. A direct watchlist visit still required login. The same credentials restored the catalog, “Hi, Sam Viewer” and Log out. |
| Search | The URL contained `q=Arrival`. Only one card remained and it identified Arrival. This catches a search that leaves all 14 cards on screen. |
| Quick view | The title request returned HTTP 200. The dialog showed Arrival, 2016, Denis Villeneuve and the response synopsis. Closing it hid the title. |
| Add to watchlist | The success message appeared, the card's add button became disabled and the Arrival row showed `PLAN_TO_WATCH`. |
| Save status | After selecting `COMPLETED` and saving, the confirmation appeared. A reload still showed value `COMPLETED` and label “Completed”, ruling out a change confined to the dropdown before saving. |

The first run timed out on a strict `/catalog` equality check. The screenshot showed a successful registration and a URL with a servlet session suffix. We reproduced the 302 redirect with an HTTP registration request. The test now accepts an optional `;jsessionid` on the exact authentication redirect paths and checks the account state on screen. The corrected journey passed twice on the same running server with different accounts, including after a fresh npm install. We kept the application’s session handling unchanged.

## 9. Requirement coverage

| CA5 section | Verified result |
| --- | --- |
| §§1.1–1.3 · Java | [4 architecture checks and 2 regressions passed](evidence/maven.txt) |
| §2.1 · Unit tests | [20 validation and 10 mocked API cases passed](evidence/unit.txt) |
| §§2.2–2.3 · React and snapshot | [5 component checks and 1 snapshot comparison passed](evidence/react.txt) |
| §§2.4–2.5 · Browser and analysis | [1 complete journey passed](evidence/cypress.txt), detailed above |

The focused Jest runs cover the same 36 cases as `npm test`. We counted each case once.

## 10. Known issues and limitations

We verified one browser on Linux. Cypress marks Electron as deprecated. We ran on port 8090 because 8080 was reserved. The server stores data in memory, so a restart clears all accounts and watchlists.

## 11. Conclusion and completion state

All required checks passed with no skips. The most useful distinction was between a selected value and a saved one. Reloading the watchlist verified that the server returned the new status. The results are ready for review.

## 12. References

Course assignment `SWT-05-CA5.pdf`, §§1.1–1.3 and §§2.1–2.5, and the four lecture decks cited in section 3. [Run evidence](evidence/) includes the original violations, the fixes, the Jest snapshot generation log and the final suite outputs.
