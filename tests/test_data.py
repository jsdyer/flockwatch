import json
import unittest
from scripts.refresh import DATA, record

class Data(unittest.TestCase):
    def test_archive(self):
        book=json.loads((DATA/'archive.json').read_text())
        self.assertGreaterEqual(len(book['records']),717)
        self.assertEqual(len(book['records']),book['editions'][-1]['rows'])
        for versions in book['records'].values():
            self.assertEqual(sorted(v['captured'] for v in versions),[v['captured'] for v in versions])

    def test_retention(self):
        book={'records':{},'editions':[]}
        self.assertEqual(record(book,'1',{'a':{'status':'active'}},'1','a'),1)
        self.assertEqual(record(book,'1',{'a':{'status':'active'}},'2','a'),0)
        self.assertEqual(record(book,'3',{'a':{'status':'revoked'}},'3','b'),1)
        self.assertEqual(len(book['records']['a']),2)
        self.assertRaises(ValueError,record,book,'4',{},'4','c')
