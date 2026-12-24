const byCy = name => cy.get(`[data-cy="${name}"]`);
// Tomcat can append a session ID to the first redirect after authentication.
const catalogPath = /^\/catalog(?:;jsessionid=[\w.-]+)?$/;
const loginPath = /^\/login(?:;jsessionid=[\w.-]+)?$/;
const arrivalCard = '[data-cy="movie-card"][data-title-id="arrival"]';
const arrivalItem = '[data-cy="watchlist-item"][data-title-id="arrival"]';

describe('ScreenLog main user journey', () => {
    it('registers, logs back in, finds Arrival, views details and saves Completed', () => {
        const email = `viewer-${crypto.randomUUID()}@example.org`;
        const password = 'MovieNight42';

        cy.visit('/register');
        byCy('name-input').type('Sam Viewer');
        byCy('email-input').type(email);
        byCy('password-input').type(password, { log: false });
        byCy('register-submit').click();
        cy.location('pathname').should('match', catalogPath);
        cy.contains('Your account is ready. Welcome to ScreenLog!').should('be.visible');

        byCy('logout-button').click();
        cy.location('pathname').should('match', loginPath);
        byCy('logout-button').should('not.exist');
        cy.visit('/watchlist');
        cy.location('pathname').should('match', loginPath);
        byCy('login-form').should('be.visible');
        byCy('email-input').type(email);
        byCy('password-input').type(password, { log: false });
        byCy('login-submit').click();
        cy.location('pathname').should('match', catalogPath);
        cy.contains('Hi, Sam Viewer').should('be.visible');
        byCy('logout-button').should('be.visible');

        byCy('search-input').type('Arrival');
        byCy('search-submit').click();
        cy.location('search').should('include', 'q=Arrival');
        byCy('movie-card').should('have.length', 1);
        cy.get(arrivalCard).should('contain.text', 'Arrival');

        cy.intercept('GET', '/api/titles/arrival').as('details');
        cy.get(arrivalCard).find('[data-cy="details-button"]').click();
        cy.wait('@details').then(({ response }) => {
            expect(response.statusCode).to.equal(200);
            const title = response.body;
            expect(title).to.include({ id: 'arrival', title: 'Arrival', creator: 'Denis Villeneuve', releaseYear: 2016 });
            expect(title.synopsis).to.be.a('string').and.not.be.empty;
            byCy('dialog-title').should('be.visible').and('have.text', title.title);
            cy.get('#dialog-meta').should('be.visible').and('contain.text', title.releaseYear);
            cy.get('#dialog-synopsis').should('be.visible').and('have.text', title.synopsis);
            cy.get('#dialog-director').should('be.visible').and('contain.text', title.creator);
        });
        byCy('dialog-close').click();
        byCy('dialog-title').should('not.be.visible');

        cy.get(arrivalCard).find('[data-cy="add-watchlist-button"]').click();
        cy.contains('Added to your watchlist.').should('be.visible');
        cy.get(arrivalCard).find('[data-cy="add-watchlist-button"]').should('be.disabled');
        byCy('watchlist-link').click();
        cy.location('pathname').should('eq', '/watchlist');
        cy.get(arrivalItem).should('contain.text', 'Arrival').within(() => {
            byCy('status-select').should('have.value', 'PLAN_TO_WATCH');
            byCy('status-select').select('COMPLETED');
            byCy('save-status-button').click();
        });
        cy.contains('Watch status updated.').should('be.visible');
        cy.reload();
        cy.get(arrivalItem).find('[data-cy="status-select"]').should('have.value', 'COMPLETED');
        cy.get(arrivalItem).find('[data-cy="status-select"] option:selected').should('have.text', 'Completed');
    });
});
