import test from 'node:test';
import assert from 'node:assert/strict';
import { attachmentMime, confirmOutgoing } from '../apps/desktop/mail-outgoing.js';

const message = {
  account: 'otavio@example.com', to: 'teste@example.com',
  subject: 'Relatório', body: 'Olá',
};

test('multipart preserves binary bytes and a Unicode filename', () => {
  const bytes = Buffer.from([0, 255, 5, 128]);
  const lines = attachmentMime(message.body, [{ name: 'ação.txt', data: bytes.toString('base64') }]);
  const boundary = /boundary="([^"]+)"/.exec(lines[0])[1];
  assert.equal(lines.filter(line => line === '--' + boundary).length, 2);
  assert.ok(lines.includes('--' + boundary + '--'));
  assert.ok(lines.includes("Content-Disposition: attachment; filename*=UTF-8''a%C3%A7%C3%A3o.txt"));
  assert.deepEqual(Buffer.from(lines.at(-3), 'base64'), bytes);
});

test('validation rejects malformed data and unsafe attachment names before confirmation', async () => {
  const fail = () => assert.fail('must neither prompt nor transmit');
  for (const attachments of [
    null, [{name: 'bad\r\nname', data: 'YWJj'}],
    [{name: 'bad\\name', data: 'YWJj'}],
    [{name: 'good.txt', data: 'Y='}],
    Array(11).fill({name: 'good.txt', data: ''}),
    [{name: 'big.txt', data: Buffer.alloc(10000001).toString('base64')}],
  ]) {
    const result = await confirmOutgoing({...message, attachments}, fail, fail);
    assert.equal(result.sent, false);
    assert.equal(typeof result.error, 'string');
  }
});

test('cancel keeps the exact attachment list in the confirmation and never transmits', async () => {
  const result = await confirmOutgoing({...message, attachments: [
    {name: 'one.txt', data: 'YWJj'}, {name: 'two.txt', data: 'ZGVm'},
  ]}, async preview => {
    assert.deepEqual(preview, {...message,names:['one.txt','two.txt']});
    return false;
  }, () => assert.fail('must not transmit'));
  assert.deepEqual(result, {sent:false,cancelled:true});
});

test('confirmed send transmits once, with only the files from that message', async () => {
  const sent = [];
  const transmit = async payload => { sent.push(payload); return {sent:true}; };
  await confirmOutgoing({...message, attachments:[{name:'one.txt', data:'YWJj'}]}, () => true, transmit);
  await confirmOutgoing(message, () => true, transmit);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].account, message.account);
  assert.match(Buffer.from(sent[0].raw, 'base64url').toString(), /multipart\/mixed[\s\S]+one\.txt/);
  const plain = Buffer.from(sent[1].raw, 'base64url').toString();
  assert.match(plain, /Content-Type: text\/plain; charset=UTF-8/);
  assert.doesNotMatch(plain, /one\.txt|multipart\/mixed/);
});
