import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { buttonClasses } from '../components/Button';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="That address doesn't exist."
      action={
        <Link to="/" className={buttonClasses('primary')}>
          Back to catalog
        </Link>
      }
    />
  );
}
