import { Button, Dropdown } from "@heroui/react";
import { Link, useNavigate } from "@tanstack/react-router";

interface NavMenuProps {
  signOut: () => void;
}

export function NavMenu({ signOut }: NavMenuProps) {
  return (
    <nav aria-label="Main">
      <div className="hidden items-center gap-1 sm:flex">
        <Link
          to="/"
          className="rounded-lg px-4 py-2 font-medium hover:bg-default"
        >
          Home
        </Link>
        <Button variant="ghost" onPress={signOut}>
          Sign out
        </Button>
      </div>
      <div className="sm:hidden">
        <PhoneMenu signOut={signOut} />
      </div>
    </nav>
  );
}

function PhoneMenu({ signOut }: NavMenuProps) {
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
          <Dropdown.Item className="min-h-11" onAction={signOut}>
            Sign out
          </Dropdown.Item>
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
