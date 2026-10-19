import { Link } from 'react-router-dom';

import { buttonClasses } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon="search"
        title="Page not found"
        description="The page you were looking for does not exist or has moved."
        action={
          <Link to="/dashboard" className={buttonClasses('primary', 'md')}>
            <Icon name="arrowLeft" className="h-4 w-4" />
            Back to rules
          </Link>
        }
      />
    </div>
  );
}
