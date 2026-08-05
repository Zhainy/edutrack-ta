import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DemoBanner } from './demo-banner';

// Mock the auth store
const mockUseAuthStore = vi.fn();
vi.mock('@/features/auth/model/auth-store', () => ({
  useAuthStore: (selector: (state: { isDemo: boolean }) => boolean) =>
    selector({ isDemo: mockUseAuthStore() }),
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('DemoBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isDemo is false', () => {
    mockUseAuthStore.mockReturnValue(false);

    const { container } = render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders banner when isDemo is true', () => {
    mockUseAuthStore.mockReturnValue(true);

    render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByText('Modo Demo — Los datos son de ejemplo.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Registrarse')).toBeInTheDocument();
  });

  it('has correct aria-label for accessibility', () => {
    mockUseAuthStore.mockReturnValue(true);

    render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Indicador de modo demo')).toBeInTheDocument();
  });

  it('navigates to /login?tab=register when register button is clicked', () => {
    mockUseAuthStore.mockReturnValue(true);

    render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Registrarse'));
    expect(mockNavigate).toHaveBeenCalledWith('/login?tab=register');
  });

  it('calls onRegisterClick prop when provided instead of navigating', () => {
    mockUseAuthStore.mockReturnValue(true);
    const onRegisterClick = vi.fn();

    render(
      <MemoryRouter>
        <DemoBanner onRegisterClick={onRegisterClick} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Registrarse'));
    expect(onRegisterClick).toHaveBeenCalledOnce();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('uses amber/warning color scheme classes', () => {
    mockUseAuthStore.mockReturnValue(true);

    render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    const banner = screen.getByRole('banner');
    expect(banner).toHaveClass('bg-amber-400/10');
    expect(banner).toHaveClass('border-amber-400/30');
  });

  it('is non-dismissible (no close button exists)', () => {
    mockUseAuthStore.mockReturnValue(true);

    render(
      <MemoryRouter>
        <DemoBanner />
      </MemoryRouter>,
    );

    // Only button should be the register CTA
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent('Registrarse');
  });
});
