import json
import unittest
from scripts.refresh import DATA, record, validate_zone_order

class Data(unittest.TestCase):
    def test_archive(self):
        book=json.loads((DATA/'archive.json').read_text())
        self.assertGreaterEqual(len(book['records']),717)
        self.assertEqual(len(book['records']),book['editions'][-1]['rows'])
        for versions in book['records'].values():
            self.assertEqual(sorted(v['captured'] for v in versions),[v['captured'] for v in versions])

    def test_zone_order_vocabulary(self):
        pending='To be determined'
        for pair in [(pending,pending),('N/A','N/A'),('PCZ-374','Active'),('PCZ 127','Revoked')]:
            validate_zone_order(*pair)
        for pair in [(pending,'Active'),('PCZ-374',pending),('TBD','TBD'),
                     ('',''),('PCZ-374','Active?'),('PCZ-374','Unknown')]:
            with self.subTest(pair=pair),self.assertRaisesRegex(ValueError,'Unknown zone/status'):
                validate_zone_order(*pair)

    def test_pending_is_retained_when_order_appears(self):
        book={'records':{},'editions':[]}
        pending={'zone':'To be determined','status':'To be determined'}
        active={'zone':'PCZ-374','status':'Active'}
        record(book,'1',{'a':pending},'1','a')
        record(book,'2',{'a':active},'2','b')
        self.assertEqual(book['records']['a'],[dict(pending,captured='1'),dict(active,captured='2')])

    def test_retention(self):
        book={'records':{},'editions':[]}
        self.assertEqual(record(book,'1',{'a':{'status':'active'}},'1','a'),1)
        self.assertEqual(record(book,'1',{'a':{'status':'active'}},'2','a'),0)
        self.assertEqual(record(book,'3',{'a':{'status':'revoked'}},'3','b'),1)
        self.assertEqual(len(book['records']['a']),2)
        self.assertRaises(ValueError,record,book,'4',{},'4','c')
