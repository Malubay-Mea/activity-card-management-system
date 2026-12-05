import { GuestNavLinks } from './GuestNavLinks';
import { StudentNavLinks } from './StudentNavLinks';
import { OfficerNavLinks } from './OfficerNavLinks';
import { CurrentUser } from '../top-bar/UserProfileMenu';

interface NavBarProps {
  currentUser: CurrentUser | null;
  loading: boolean;
  pathname: string;
  isOfficer: boolean;
  isStudent: boolean;
}

export function NavBar({
  currentUser,
  loading,
  pathname,
  isOfficer,
  isStudent,
}: NavBarProps) {
  return (
    <>
      {/* 1. NOT LOGGED IN: ONLY Show Sign In & Register */}
      {!currentUser && !loading && <GuestNavLinks pathname={pathname} />}

      {/* 2. LOGGED IN AS STUDENT: ONLY Show Student Activity Card */}
      {isStudent && <StudentNavLinks />}

      {/* 3. LOGGED IN AS STUDENT GOVERNMENT OFFICER: ONLY Show Officer Tools */}
      {isOfficer && <OfficerNavLinks pathname={pathname} />}
    </>
  );
}
