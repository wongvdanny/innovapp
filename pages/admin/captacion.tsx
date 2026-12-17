import { GetServerSideProps } from 'next'
import AdminLayout, { SectionTabs, useTab } from '../../components/admin/AdminLayout'
import Campanas from '../../components/admin/captacion/Campanas'
import PromoWebgratis from '../../components/admin/captacion/PromoWebgratis'
import Registros from '../../components/admin/captacion/Registros'
import { exigirAdmin } from '../../lib/facturacion/api'

const PESTANAS: [string, string][] = [['registros', 'Registros'], ['campanas', 'Campañas'], ['webgratis', 'Webgratis']]

export default function Captacion() {
  const tab = useTab(PESTANAS.map(p => p[0]), 'registros')
  return (
    <AdminLayout title="Captación">
      <SectionTabs tabs={PESTANAS} current={tab} />
      {tab === 'registros' ? <Registros /> : tab === 'campanas' ? <Campanas /> : <PromoWebgratis />}
    </AdminLayout>
  )
}

export const getServerSideProps: GetServerSideProps = async ctx => (await exigirAdmin(ctx)) ?? { props: {} }
