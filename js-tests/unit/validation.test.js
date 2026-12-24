const { isValidEmail, validateRegistration } = require('../../src/main/resources/static/js/validation.js');

describe('isValidEmail', () => {
    test.each(['sam@example.org', '  sam+movies@film.example.org  '])('accepts %p', email => {
        expect(isValidEmail(email)).toBe(true);
    });

    test.each(['', '   ', 'sam', '@example.org', 'sam@example', 's am@example.org',
        'sam@@example.org', null, 42])('rejects %p', email => {
        expect(isValidEmail(email)).toBe(false);
    });
});

describe('validateRegistration', () => {
    const valid = { displayName: 'Sam', email: 'sam@example.org', password: '12345678' };
    const nameError = 'Please enter your name.';
    const emailError = 'Please enter a valid email address.';
    const passwordError = 'Password must contain at least 8 characters.';

    test('accepts a complete form at the eight-character password boundary', () => {
        expect(validateRegistration(valid)).toEqual({ isValid: true, errors: [] });
    });

    test.each([
        ['blank name', { ...valid, displayName: '   ' }, [nameError]],
        ['invalid email', { ...valid, email: 'sam@example' }, [emailError]],
        ['seven-character password', { ...valid, password: '1234567' }, [passwordError]],
        ['missing email and password', { displayName: 'Sam' }, [emailError, passwordError]],
        ['empty fields', { displayName: '', email: '', password: '' }, [nameError, emailError, passwordError]],
        ['empty object', {}, [nameError, emailError, passwordError]],
        ['absent form', undefined, [nameError, emailError, passwordError]],
        ['non-string fields', { displayName: 1, email: [], password: 12345678 }, [nameError, emailError, passwordError]]
    ])('reports all and only the relevant errors for %s', (_, form, errors) => {
        expect(validateRegistration(form)).toEqual({ isValid: false, errors });
    });
});
