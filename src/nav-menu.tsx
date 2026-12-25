import {
  Button,
  Dropdown,
  type UseOverlayStateReturn,
  useOverlayState,
} from "@heroui/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAccount } from "./accounts/account.ts";
import { HelpPanel } from "./help/help-panel.tsx";

const LINK_STYLE = "rounded-lg px-4 py-2 font-medium hover:bg-default";

interface NavMenuProps {
  signOut: () => void;
}

export function NavMenu({ signOut }: NavMenuProps) {
  const { status } = useAccount();
  const helpPanel = useOverlayState();
  return (
    <nav aria-label="Main">
      <div className="hidden items-center gap-1 sm:flex">
        <Link to="/" className={LINK_STYLE}>
          Home
        </Link>
        {status === "player" && (
          <Link to="/games" className={LINK_STYLE}>
            Your Games
          </Link>
        )}
        <Button variant="ghost" onPress={helpPanel.open}>
          Help Agent
        </Button>
        {status === "visitor" && (
          <Link to="/sign-in" className={LINK_STYLE}>
            Sign in
          </Link>
        )}
        {status === "player" && (
          <>
            <Link to="/profile" className={LINK_STYLE}>
              Profile
            </Link>
            <Button variant="ghost" onPress={signOut}>
              Sign out
            </Button>
          </>
        )}
      </div>
      <div className="sm:hidden">
        <PhoneMenu signOut={signOut} helpPanel={helpPanel} />
      </div>
      <HelpPanel state={helpPanel} />
    </nav>
  );
}

interface PhoneMenuProps extends NavMenuProps {
  helpPanel: UseOverlayStateReturn;
}

function PhoneMenu({ signOut, helpPanel }: PhoneMenuProps) {
  const { status } = useAccount();
  const navigate = useNavigate();
  return (
    <Dropdown>
      <Button variant="ghost" size="lg">
        <MenuIcon />
        Menu
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu aria-label="Main">
          <Dropdown.Item
            className="min-h-11"
            onAction={() => navigate({ to: "/" })}
          >
            Home
          </Dropdown.Item>
          {status === "player" && (
            <Dropdown.Item
              className="min-h-11"
              onAction={() => navigate({ to: "/games" })}
            >
              Your Games
            </Dropdown.Item>
          )}
          <Dropdown.Item className="min-h-11" onAction={helpPanel.open}>
            Help Agent
          </Dropdown.Item>
          {status === "visitor" && (
            <Dropdown.Item
              className="min-h-11"
              onAction={() => navigate({ to: "/sign-in" })}
            >
              Sign in
            </Dropdown.Item>
          )}
          {status === "player" && (
            <Dropdown.Item
              className="min-h-11"
              onAction={() => navigate({ to: "/profile" })}
            >
              Profile
            </Dropdown.Item>
          )}
          {status === "player" && (
            <Dropdown.Item className="min-h-11" onAction={signOut}>
              Sign out
            </Dropdown.Item>
          )}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="size-5 stroke-current stroke-2"
    >
      <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
    </svg>
  );
}
