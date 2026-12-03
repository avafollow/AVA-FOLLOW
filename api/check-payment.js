import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://vjsymzbaiyzuryvdniwd.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_tcxsNyytQ_quQ6ODuWtF8w_j96MyTYq';
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const rawOrderCode = (req.query.orderCode || req.body?.orderCode || '').toString().toUpperCase().trim();
  const orderCode = rawOrderCode.replace(/[^A-Z0-9_-]/g, '');
  const expectedAmount = Number(req.query.amount || req.body?.amount || 0);

  if (!orderCode || orderCode.length < 6) {
    return res.status(400).json({ success: false, error: 'Thiếu hoặc sai định dạng mã đơn orderCode' });
  }

  try {
    // 1. Chỉ đối soát CHÍNH XÁC mã đơn duy nhất trong Supabase Storage (chặn trùng substring)
    const filePath = `sepay/orders/${orderCode}.json`;
    const download = await supabaseAdmin.storage
      .from('ava_data_sync')
      .download(filePath);

    if (download.data) {
      const text = await download.data.text();
      const verifiedRecord = JSON.parse(text);

      // 2. Chặn Replay Attack: Mỗi mã giao dịch SePay chỉ được sử dụng 1 lần duy nhất
      if (verifiedRecord.redeemed === true) {
        return res.status(200).json({
          success: true,
          verified: false,
          status: 'ALREADY_REDEEMED',
          orderCode,
          message: 'Mã giao dịch này đã được ghi nhận và cộng Xu/kích hoạt trước đó. Không thể dùng lại.'
        });
      }

      // 3. Kiểm tra khớp số tiền thực nhận >= số tiền đơn hàng yêu cầu
      const paidAmount = Number(verifiedRecord.transferAmount || 0);
      if (expectedAmount > 0 && paidAmount < expectedAmount) {
        return res.status(200).json({
          success: true,
          verified: false,
          status: 'UNDERPAID',
          orderCode,
          amount: paidAmount,
          expectedAmount,
          message: `Số tiền thực chuyển (${paidAmount.toLocaleString()}đ) chưa đủ mức yêu cầu (${expectedAmount.toLocaleString()}đ).`
        });
      }

      // 4. Đánh dấu đã sử dụng (redeemed = true) ngay trên server trước khi trả kết quả
      const consumedRecord = {
        ...verifiedRecord,
        redeemed: true,
        redeemedAt: new Date().toISOString()
      };
      try {
        await supabaseAdmin.storage
          .from('ava_data_sync')
          .upload(filePath, JSON.stringify(consumedRecord), {
            upsert: true,
            contentType: 'application/json'
          });
      } catch (markErr) {
        console.warn('⚠️ Không thể cập nhật cờ redeemed:', markErr?.message);
      }

      return res.status(200).json({
        success: true,
        verified: true,
        status: 'PAID',
        orderCode,
        amount: paidAmount || expectedAmount,
        transaction: consumedRecord,
        message: 'SePay đã xác nhận nhận tiền thành công từ ngân hàng Techcombank!'
      });
    }

    // 5. Nếu tiền chưa về tài khoản Techcombank: Trả về trạng thái PENDING an toàn tuyệt đối
    return res.status(200).json({
      success: true,
      verified: false,
      status: 'PENDING',
      orderCode,
      message: 'Hệ thống chưa nhận được biến động số dư từ Techcombank (19035907828017). Vui lòng hoàn tất chuyển khoản đúng nội dung.'
    });
  } catch (err) {
    console.error('Lỗi check-payment:', err);
    return res.status(200).json({
      success: true,
      verified: false,
      status: 'PENDING',
      orderCode,
      message: 'Đang kiểm tra biến động số dư từ SePay...'
    });
  }
}
