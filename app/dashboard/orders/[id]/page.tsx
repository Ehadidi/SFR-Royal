import OrderDetailsClient from './OrderDetailsClient';

export async function generateStaticParams() {
  return [
    { id: '1234' },
    { id: '1235' },
    { id: '1236' },
    { id: '1233' },
    { id: '1237' },
    { id: '1238' },
    { id: '1232' },
    { id: '1239' },
    { id: '1240' },
    { id: '1241' },
    { id: '1231' },
    { id: '1242' }
  ];
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailsClient orderId={id} />;
}
