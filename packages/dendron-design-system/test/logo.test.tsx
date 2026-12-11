import React from 'react';
import { createRoot } from 'react-dom/client';
import { Default as Logo } from '../stories/Logo.stories';

describe('Logo', () => {
  it('renders without crashing', () => {
    const div = document.createElement('div');
    const root = createRoot(div);
    root.render(<Logo />);
    root.unmount();
  });
});
