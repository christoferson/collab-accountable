import { UserMenu } from '../features/account/UserMenu';
import { GlobalSearch } from '../features/search/GlobalSearch';

/** Above every screen: search on the left, the signed-in person on the right. */
export function TopBar() {
  return (
    <header className="mb-4 flex items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <GlobalSearch />
      </div>
      <UserMenu />
    </header>
  );
}
