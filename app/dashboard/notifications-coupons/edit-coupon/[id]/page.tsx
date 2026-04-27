import EditCouponClient from './EditCouponClient';

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditCouponClient couponId={id} />;
}
