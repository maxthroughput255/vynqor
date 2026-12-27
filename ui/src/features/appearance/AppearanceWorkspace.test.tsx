import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import uiReducer from '../../store/uiSlice';
import { AppearanceWorkspace } from './AppearanceWorkspace';

describe('AppearanceWorkspace', () => {
  it('toggles dark mode through Redux store', () => {
    const store = configureStore({
      reducer: { ui: uiReducer },
    });

    render(
      <Provider store={store}>
        <AppearanceWorkspace />
      </Provider>
    );

    expect(screen.getByText('Active: Light Mode')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('Active: Dark Mode')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Comfortable/i }));
    expect(store.getState().ui.textSize).toBe('comfortable');
    expect(document.documentElement.getAttribute('data-text-size')).toBe('comfortable');
  });
});
