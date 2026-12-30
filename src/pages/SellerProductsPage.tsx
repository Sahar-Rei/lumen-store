import { ListingManager } from '../components/ListingManager';
import { PageHeader } from '../components/PageHeader';

export function SellerProductsPage() {
  return (
    <>
      <PageHeader title="Seller Workspace" description="Create and manage the products you sell." />
      <ListingManager heading="Your listings" />
    </>
  );
}
