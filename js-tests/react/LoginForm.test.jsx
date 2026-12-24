import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginForm from '../../js/react/LoginForm';

function renderLogin() {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    return {
        user,
        onSubmit,
        email: screen.getByRole('textbox', { name: 'Email' }),
        password: screen.getByLabelText('Password'),
        submit: screen.getByRole('button', { name: 'Log in' })
    };
}

describe('LoginForm', () => {
    test('shows an empty email input, a masked password input and a login button', () => {
        const { email, password, submit } = renderLogin();
        expect(email).toBeVisible();
        expect(email).toHaveAttribute('type', 'email');
        expect(email).toHaveValue('');
        expect(password).toBeVisible();
        expect(password).toHaveAttribute('type', 'password');
        expect(password).toHaveValue('');
        expect(submit).toBeVisible();
    });

    test('reflects typing and submits both credentials once on click', async () => {
        const { user, onSubmit, email, password, submit } = renderLogin();
        const credentials = { email: 'sam@example.org', password: 'movie night ' };
        await user.type(email, credentials.email);
        await user.type(password, credentials.password);
        expect(email).toHaveValue(credentials.email);
        expect(password).toHaveValue(credentials.password);
        expect(onSubmit).not.toHaveBeenCalled();

        await user.click(submit);
        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(onSubmit).toHaveBeenCalledWith(credentials);
    });

    test.each([
        ['both fields', '', ''],
        ['email', '', 'movie night'],
        ['password', 'sam@example.org', '']
    ])('blocks submission with %s empty', async (_, address, secret) => {
        const { user, onSubmit, email, password, submit } = renderLogin();
        if (address) await user.type(email, address);
        if (secret) await user.type(password, secret);
        await user.click(submit);
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
