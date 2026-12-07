/**
 * Supabase Client & Data Synchronization Service
 * Đồng bộ toàn bộ dữ liệu người dùng, ví Xu, hợp đồng Escrow, KYC và tiếp thị liên kết
 * Nền tảng AVA FOLLOW GROWTH OS
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Cấu hình kết nối từ biến môi trường hoặc cấu hình mặc định an toàn
const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://vjsymzbaiyzuryvdniwd.supabase.co';
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_tcxsNyytQ_quQ6ODuWtF8w_j96MyTYq';
const SUPABASE_SERVICE_ROLE_KEY = (import.meta as any).env?.VITE_SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

// Khởi tạo Supabase client chính thức
export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
});

// Supabase Admin client dùng cho các tác vụ đồng bộ hệ thống & bảo mật
export const supabaseAdmin: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  }
});

export const isSupabaseConfigured = (): boolean => {
  return Boolean(SUPABASE_URL && (SUPABASE_ANON_KEY || SUPABASE_SERVICE_ROLE_KEY));
};

export const getSupabaseConfig = () => {
  return {
    url: SUPABASE_URL,
    isReady: isSupabaseConfigured(),
    projectRef: 'vjsymzbaiyzuryvdniwd'
  };
};

/**
 * 0. KEEP-ALIVE HEARTBEAT: Tự động ghi nhận hoạt động thực để Supabase không bao giờ bị tạm dừng
 */
export async function pingSupabaseKeepAlive(source = 'web_client') {
  try {
    const { data: existing } = await supabase
      .from('system_keepalive')
      .select('ping_count')
      .eq('id', 1)
      .maybeSingle();

    const nextCount = Number(existing?.ping_count || 0) + 1;
    await supabase.from('system_keepalive').upsert({
      id: 1,
      service_name: 'AVA_FOLLOW_SUPABASE',
      status: 'ACTIVE',
      ping_count: nextCount,
      last_ping_source: source,
      last_ping_at: new Date().toISOString()
    }, { onConflict: 'id' });
  } catch {}
}

/**
 * 1. ĐỒNG BỘ SỔ CÁI XU & TOKEN (TOKEN LEDGER)
 */
export async function syncTokenLedgerToSupabase(record: {
  userId: string;
  txType: string;
  tokenAmount: number;
  tokenBalanceAfter: number;
  vndEquivalent: number;
  note: string;
}) {
  try {
    // 1. Thử gửi tới bảng Postgres token_ledger
    const { error: dbError } = await supabaseAdmin.from('token_ledger').insert([{
      user_id: record.userId,
      user_email: (record as any).userEmail || 'creator@avafollow.vn',
      tx_type: record.txType,
      token_amount: record.tokenAmount,
      balance_after: record.tokenBalanceAfter,
      vnd_equivalent: record.vndEquivalent,
      note: record.note
    }]);

    if (!dbError) return { success: true };

    // 2. Fallback lưu trữ an toàn vào Storage bucket ava_data_sync
    const logId = `tx_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(`transactions/${logId}.json`, JSON.stringify(record, null, 2), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true, fallback: true };
  } catch (err: any) {
    console.warn('Lưu sổ cái biến động Xu:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 2. ĐỒNG BỘ HỒ SƠ KYC LÊN SUPABASE
 */
export async function syncKycToSupabase(kycData: {
  userId: string;
  fullName: string;
  idNumber: string;
  dateOfBirth: string;
  frontIdCardUrl: string;
  backIdCardUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  userEmail?: string;
}) {
  try {
    const payload = {
      user_id: kycData.userId,
      user_email: kycData.userEmail || `${kycData.userId}@avafollow.vn`,
      full_name: kycData.fullName,
      id_number: kycData.idNumber,
      date_of_birth: kycData.dateOfBirth,
      front_id_card_url: kycData.frontIdCardUrl,
      back_id_card_url: kycData.backIdCardUrl,
      bank_name: kycData.bankName,
      bank_account_number: kycData.bankAccountNumber,
      bank_account_holder: kycData.bankAccountHolder,
      status: 'pending'
    };

    const { error: dbError } = await supabaseAdmin.from('kyc_verifications').insert([payload]);
    if (!dbError) return { success: true };

    // Fallback sync to Storage
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(`kyc/${kycData.userId}.json`, JSON.stringify(payload, null, 2), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true, fallback: true };
  } catch (err: any) {
    console.warn('Lưu hồ sơ KYC:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 3. ĐỒNG BỘ HỢP ĐỒNG KÝ QUỸ ESCROW (KHÓA XU BẢO VỆ 2 BÊN)
 */
export async function syncEscrowContractToSupabase(contract: {
  contractCode: string;
  clientName: string;
  kocName: string;
  kocHandle: string;
  title: string;
  category: string;
  totalEscrowAmount: string;
  requirements: string;
  deadlineDays: number;
  status: string;
}) {
  try {
    const rawAmount = parseInt(contract.totalEscrowAmount.replace(/\D/g, '')) || 0;
    const platformFee = Math.round(rawAmount * 0.20);
    const kocPayout = rawAmount - platformFee;

    const payload = {
      contract_code: contract.contractCode,
      client_name: contract.clientName,
      koc_name: contract.kocName,
      koc_handle: contract.kocHandle,
      title: contract.title,
      category: contract.category,
      total_escrow_amount: rawAmount,
      koc_payout_amount: kocPayout,
      platform_fee: platformFee,
      requirements: contract.requirements,
      deadline_days: contract.deadlineDays,
      status: contract.status
    };

    const { error: dbError } = await supabaseAdmin
      .from('escrow_contracts')
      .upsert([payload], { onConflict: 'contract_code' });
    if (!dbError) return { success: true };

    // Fallback Storage sync
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(`escrow/${contract.contractCode}.json`, JSON.stringify(payload, null, 2), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true, fallback: true };
  } catch (err: any) {
    console.warn('Lưu hợp đồng Escrow:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 4. ĐỒNG BỘ ĐƠN ĐẶT MUA GÓI TĂNG TRƯỞNG DỊCH VỤ
 */
export async function syncOrderToSupabase(order: {
  userId: string;
  packageId: string;
  packageTitle: string;
  category: string;
  priceVnd: number;
  tokenPaid: number;
  paymentCurrency: string;
  targetUrl: string;
  targetQuantity: number;
}) {
  try {
    const payload = {
      user_id: order.userId,
      package_id: order.packageId,
      package_title: order.packageTitle,
      category: order.category,
      price_vnd: order.priceVnd,
      coins_paid: order.tokenPaid,
      target_url: order.targetUrl,
      target_quantity: order.targetQuantity,
      status: 'running'
    };

    const { error: dbError } = await supabaseAdmin.from('service_orders').insert([payload]);
    if (!dbError) return { success: true };

    const orderId = `order_${Date.now()}`;
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(`orders/${orderId}.json`, JSON.stringify(payload, null, 2), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true, fallback: true };
  } catch (err: any) {
    console.warn('Lưu đơn hàng:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 5. TẠO HOẶC ĐỒNG BỘ TÀI KHOẢN NGƯỜI DÙNG MỚI LÊN SUPABASE AUTH
 * Tự động cấp 50.000 Xu chào mừng vào Ô Thưởng Mua Gói và lưu mã giới thiệu người mời
 */
export async function registerUserToSupabase(user: {
  email: string;
  password?: string;
  name: string;
  tiktokHandle?: string;
  referredBy?: string;
}) {
  try {
    const defaultPassword = user.password || 'Password123@#$';
    const { data, error } = await supabase.auth.signUp({
      email: user.email,
      password: defaultPassword,
      options: {
        data: {
          name: user.name,
          tiktokHandle: user.tiktokHandle || '',
          coins: 50000, // +50.000 Xu chào mừng vào Ô Thưởng Mua Gói (1 lần duy nhất)
          referredBy: user.referredBy || ''
        }
      }
    });

    if (error) {
      // Nếu email đã tồn tại, tiến hành đăng nhập
      if (error.message.includes('already')) {
        const loginRes = await supabase.auth.signInWithPassword({
          email: user.email,
          password: defaultPassword
        });
        return { success: true, user: loginRes.data.user };
      }
      return { success: false, error: error.message };
    }

    return { success: true, user: data.user };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * 6. KẾT NỐI ĐĂNG NHẬP OAUTH CÁC NỀN TẢNG QUA SUPABASE & DIRECT LOGIN
 */
export async function signInWithGoogleOAuth(includeYouTubeScopes = true, selectAccount = false) {
  const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://avafollowpro.vercel.app';
  try {
    // Khi kết nối YouTube (includeYouTubeScopes = true): BẮT BUỘC xin quyền `youtube.readonly`
    // để đọc chính xác Tên kênh, Logo yt3 thật và Số Subscribe thật của chính Gmail đó (tuyệt đối không đoán mò theo email prefix!).
    const scopes = includeYouTubeScopes
      ? 'openid email profile https://www.googleapis.com/auth/youtube.readonly'
      : 'openid email profile';
    const res = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectOrigin,
        scopes,
        queryParams: selectAccount
          ? { prompt: 'select_account consent', access_type: 'offline' }
          : includeYouTubeScopes
            ? { access_type: 'offline' }
            : undefined
      }
    });
    return res;
  } catch (err: any) {
    console.warn('Google OAuth error:', err);
    return { data: null, error: err };
  }
}

export async function signInWithTikTokOAuth(forceAccountSwitch = false) {
  const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://avafollowpro.vercel.app';
  const redirectUri = `${redirectOrigin}/?tiktok_oauth=1`;
  const clientKey = ((import.meta as any).env?.VITE_TIKTOK_CLIENT_KEY || '').trim();
  if (clientKey) {
    const switchParam = forceAccountSwitch ? '&disable_auto_auth=1' : '';
    const authUrl = `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(clientKey)}&scope=user.info.basic&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&state=ava_tiktok_oauth${switchParam}`;
    return { data: { url: authUrl, isDirectProvider: true }, error: null };
  }
  try {
    const res = await fetch(
      `/api/tiktok-oauth-callback?action=auth-url&redirect_uri=${encodeURIComponent(redirectUri)}${forceAccountSwitch ? '&force_switch=1' : ''}`
    );
    const json = await res.json();
    if (json?.success && json?.authUrl) {
      return { data: { url: json.authUrl, isDirectProvider: true }, error: null };
    }
    return {
      data: null,
      error: { message: json?.message || 'Chưa cấu hình TIKTOK_CLIENT_KEY trên Vercel.' }
    };
  } catch (err: any) {
    return {
      data: null,
      error: { message: err?.message || 'Không thể kết nối cổng đăng nhập TikTok.' }
    };
  }
}

export async function signInWithFacebookOAuth(_includeEngagementScopes = false, forceReauth = false) {
  const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://avafollowpro.vercel.app';
  try {
    // Xác thực trực tiếp tài khoản Facebook THẬT qua Meta OAuth (public_profile, email)
    // Mode 1 (forceReauth = false): Vào thẳng tài khoản Facebook đang đăng nhập
    // Mode 2 (forceReauth = true): Dùng auth_type='reauthenticate' để người dùng đổi sang tài khoản Facebook khác
    const res = await supabase.auth.signInWithOAuth({
      provider: 'facebook',
      options: {
        redirectTo: redirectOrigin,
        scopes: 'public_profile,email',
        ...(forceReauth ? { queryParams: { auth_type: 'reauthenticate' } } : {})
      }
    });
    return res;
  } catch (err: any) {
    console.warn('Facebook OAuth error:', err);
    return { data: null, error: err };
  }
}

/**
 * Tải lười Facebook JS SDK (xfbml=0) CHỈ KHI người dùng bấm kết nối Facebook.
 * Tránh tải 300KB SDK & chạy DOM MutationObserver toàn trang gây giật lag khi chuyển tab!
 */
let fbSdkLoadPromise: Promise<any> | null = null;
function ensureFacebookSDKLoaded(): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if ((window as any).FB) return Promise.resolve((window as any).FB);
  if (fbSdkLoadPromise) return fbSdkLoadPromise;

  fbSdkLoadPromise = new Promise((resolve) => {
    const timeout = setTimeout(() => resolve((window as any).FB || null), 3500);
    const existing = document.getElementById('ava-fb-jssdk');
    if (existing) {
      const check = setInterval(() => {
        if ((window as any).FB) {
          clearInterval(check);
          clearTimeout(timeout);
          resolve((window as any).FB);
        }
      }, 100);
      setTimeout(() => clearInterval(check), 3500);
      return;
    }
    const script = document.createElement('script');
    script.id = 'ava-fb-jssdk';
    script.async = true;
    script.defer = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://connect.facebook.net/vi_VN/sdk.js#xfbml=0&version=v19.0';
    script.onload = () => {
      clearTimeout(timeout);
      resolve((window as any).FB || null);
    };
    script.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };
    document.body.appendChild(script);
  });
  return fbSdkLoadPromise;
}

/**
 * Kiểm tra ngầm phiên Facebook đã kết nối trên trình duyệt qua Facebook JS SDK (`FB.getLoginStatus`)
 * Hoàn toàn KHÔNG bật popup & KHÔNG chuyển hướng sang màn hình xác nhận "Bạn từng đăng nhập vào AVA FOLLOW..."
 */
export async function checkFacebookSDKSilentSession(): Promise<{
  connected: boolean;
  accessToken?: string;
  userId?: string;
  name?: string;
  email?: string;
  avatar?: string;
}> {
  const FB = await ensureFacebookSDKLoaded();
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !FB) {
      resolve({ connected: false });
      return;
    }
    const appId =
      ((import.meta as any).env?.VITE_FACEBOOK_APP_ID || '').trim() ||
      localStorage.getItem('ava_facebook_app_id') ||
      '1574154307820968';

    let settled = false;
    const finish = (val: any) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = setTimeout(() => finish({ connected: false }), 2500);

    try {
      FB.init({
        appId,
        cookie: true,
        xfbml: false,
        version: 'v19.0'
      });

      FB.getLoginStatus((response: any) => {
        if (response?.status === 'connected' && response?.authResponse?.accessToken) {
          const accessToken = response.authResponse.accessToken;
          const userId = response.authResponse.userID || '';
          try {
            localStorage.setItem('ava_facebook_oauth_token', accessToken);
          } catch {}
          FB.api('/me', { fields: 'id,name,email,picture.type(large)' }, (me: any) => {
            clearTimeout(timer);
            if (!me || me.error || !me.id || !me.name) {
              finish({ connected: false });
              return;
            }
            const avatar = me?.picture?.data?.url || `https://graph.facebook.com/${me.id}/picture?type=large`;
            finish({
              connected: true,
              accessToken,
              userId: me.id,
              name: me.name,
              email: me.email || '',
              avatar
            });
          });
        } else {
          clearTimeout(timer);
          finish({ connected: false });
        }
      });
    } catch {
      clearTimeout(timer);
      finish({ connected: false });
    }
  });
}

/**
 * Kết nối Facebook JS SDK trực tiếp trong trình duyệt (không làm đăng xuất phiên Google hiện tại)
 * Chỉ xin quyền cơ bản public_profile,email để đảm bảo 1 chạm không bị Meta chặn.
 */
export async function loginFacebookWithSDK(_includeEngagementScopes = false): Promise<{
  success: boolean;
  accessToken?: string;
  userId?: string;
  name?: string;
  avatar?: string;
  error?: string;
}> {
  const FB = await ensureFacebookSDKLoaded();
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !FB) {
      resolve({ success: false, error: 'Facebook SDK chưa sẵn sàng trên trình duyệt.' });
      return;
    }
    const appId =
      ((import.meta as any).env?.VITE_FACEBOOK_APP_ID || '').trim() ||
      localStorage.getItem('ava_facebook_app_id') ||
      '1574154307820968';

    try {
      FB.init({
        appId,
        cookie: true,
        xfbml: false,
        version: 'v19.0'
      });

      const scope = 'public_profile,email';

      FB.login(
        (response: any) => {
          if (response?.authResponse?.accessToken) {
            const accessToken = response.authResponse.accessToken;
            const userId = response.authResponse.userID || '';
            try {
              localStorage.setItem('ava_facebook_oauth_token', accessToken);
            } catch {}

            FB.api('/me', { fields: 'id,name,picture.type(large)' }, (me: any) => {
              resolve({
                success: true,
                accessToken,
                userId: me?.id || userId,
                name: me?.name || userId || 'Facebook User',
                avatar: me?.picture?.data?.url || ''
              });
            });
          } else {
            resolve({
              success: false,
              error: 'Người dùng đã hủy hoặc Meta từ chối cấp quyền đăng nhập Facebook.'
            });
          }
        },
        { scope, return_scopes: true }
      );
    } catch (err: any) {
      resolve({ success: false, error: err?.message || 'Lỗi Facebook SDK.' });
    }
  });
}

/**
 * 7. ĐỒNG BỘ TOÀN BỘ HỒ SƠ & VÍ TIỀN NGƯỜI DÙNG LÊN SUPABASE
 */
export async function syncUserProfileToSupabase(userProfile: any) {
  try {
    if (!userProfile || !userProfile.email) return { success: false };

    const cleanDep = Math.max(0, Number(userProfile.depositCoins) || 0);
    const cleanMis = Math.max(0, Number(userProfile.missionCoins) || 0);
    const cleanCross = Math.max(0, Number(userProfile.crossFollowCoins) || 0);
    const rawTotal = userProfile.avaliveCoins !== undefined
      ? Number(userProfile.avaliveCoins) || 0
      : (userProfile.coinsBalance !== undefined ? Number(userProfile.coinsBalance) || 0 : (Number(userProfile.tokenBalance) || 0));
    const effectiveTotal = Math.max(rawTotal, cleanDep + cleanMis + cleanCross);
    const unallocated = Math.max(0, effectiveTotal - (cleanDep + cleanMis + cleanCross));
    const normalizedMis = cleanMis + unallocated;
    const hasExplicitMutation = Boolean(userProfile.walletRevision && Number(userProfile.walletRevision) > 0) || Boolean(userProfile.balanceUpdatedAt);

    // BẢO VỆ CHỐNG GHI ĐÈ 0 XU: Nếu phiên vừa đăng nhập chưa đồng bộ (0 Xu, chưa có walletRevision/balanceUpdatedAt),
    // tuyệt đối không ghi đè xóa số dư Xu đang lưu trên Supabase!
    if (effectiveTotal === 0 && !hasExplicitMutation) {
      const { data: existingRow } = await supabaseAdmin
        .from('user_profiles')
        .select('avalive_coins, mission_coins, deposit_coins, cross_follow_coins')
        .eq('email', userProfile.email.toLowerCase().trim())
        .maybeSingle();
      const dbExistingTotal = Math.max(
        Number(existingRow?.avalive_coins) || 0,
        (Number(existingRow?.mission_coins) || 0) + (Number(existingRow?.deposit_coins) || 0) + (Number(existingRow?.cross_follow_coins) || 0)
      );
      if (dbExistingTotal > 0) {
        return { success: true, skippedZeroOverwrite: true };
      }
    }

    const payload = {
      id: userProfile.id || userProfile.email,
      email: userProfile.email.toLowerCase().trim(),
      name: userProfile.name,
      avatar: userProfile.avatar,
      phone: userProfile.phone,
      bio: userProfile.bio,
      tiktok_connected: userProfile.tiktokConnected,
      facebook_connected: userProfile.facebookConnected,
      youtube_connected: userProfile.youtubeConnected,
      avalive_coins: effectiveTotal,
      deposit_coins: cleanDep,
      mission_coins: normalizedMis,
      cross_follow_coins: cleanCross,
      affiliate_balance_vnd: userProfile.affiliateBalanceVND ?? 0,
      coins_value_vnd: `${normalizedMis.toLocaleString()}đ`,
      granted_coins_total: Number(userProfile.grantedCoinsTotal) || 0,
      locked_escrow_coins: userProfile.lockedEscrowCoins,
      pending_commission_vnd: userProfile.pendingCommissionVND,
      total_commission_withdrawn_vnd: userProfile.totalCommissionWithdrawnVND,
      rank_level: userProfile.rankLevel,
      kyc_status: userProfile.kycStatus,
      bank_info: userProfile.bankInfo,
      transactions: userProfile.transactions,
      custom_ref_code: userProfile.customRefCode || '',
      referred_by: userProfile.referredBy || '',
      updated_at: new Date().toISOString()
    };

    const { error: dbError } = await supabaseAdmin
      .from('user_profiles')
      .upsert([payload], { onConflict: 'email' });

    // Luôn đồng bộ danh sách nhiều tài khoản (TikTok / Facebook / YouTube) & metadata đầy đủ qua Storage để đồng bộ mọi thiết bị
    const cleanEmail = userProfile.email.toLowerCase().replace(/[^a-zA-Z0-9_.-]/g, '_');
    const slimProfile = {
      ...userProfile,
      avaliveCoins: effectiveTotal,
      tokenBalance: effectiveTotal,
      depositCoins: cleanDep,
      missionCoins: normalizedMis,
      crossFollowCoins: cleanCross,
      coinsValueVND: `${normalizedMis.toLocaleString()}đ`,
      balanceUpdatedAt: userProfile.balanceUpdatedAt || new Date().toISOString(),
      transactions: Array.isArray(userProfile.transactions) ? userProfile.transactions.slice(0, 60) : []
    };
    supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(`profiles/${cleanEmail}.json`, JSON.stringify(slimProfile), {
        contentType: 'application/json',
        upsert: true
      })
      .catch(() => {});

    return { success: true, fallback: Boolean(dbError) };
  } catch (err: any) {
    console.warn('Lưu hồ sơ người dùng lên Supabase:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 8. ĐỒNG BỘ TOÀN BỘ CHIẾN DỊCH THẬT LÊN SUPABASE (PHỦ TOÀN CỘNG ĐỒNG)
 */
const CAMPAIGNS_SYNC_PATH = 'campaigns/all_campaigns.json';
const TASKS_SYNC_PATH = 'tasks/all_tasks.json';

export async function syncCampaignsToSupabase(
  campaigns: any[],
  archivedCampaigns?: any[],
  deletedCampaignIds?: string[]
) {
  try {
    if (!Array.isArray(campaigns)) return { success: false };

    let finalArchived = archivedCampaigns;
    let finalDeletedIds = deletedCampaignIds;
    if (finalArchived === undefined || finalDeletedIds === undefined) {
      try {
        if (typeof window !== 'undefined') {
          if (finalArchived === undefined) {
            const rawArch = localStorage.getItem('ava_archived_campaigns');
            finalArchived = rawArch ? JSON.parse(rawArch) : [];
          }
          if (finalDeletedIds === undefined) {
            const rawDel = localStorage.getItem('ava_deleted_campaign_ids');
            finalDeletedIds = rawDel ? JSON.parse(rawDel) : [];
          }
        }
      } catch {}
    }

    // Luôn lưu full JSON lên Storage để giữ đầy đủ platform, multiTargets, avatar, channelName, creator, archivedCampaigns... cho MỌI tài khoản tải về
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(
        CAMPAIGNS_SYNC_PATH,
        JSON.stringify({
          campaigns,
          archivedCampaigns: Array.isArray(finalArchived) ? finalArchived : [],
          deletedCampaignIds: Array.isArray(finalDeletedIds) ? finalDeletedIds : [],
          updatedAt: new Date().toISOString()
        }),
        {
          contentType: 'application/json',
          upsert: true
        }
      );

    // Đồng bộ song song vào bảng SQL campaigns nếu có
    if (campaigns.length > 0) {
      try {
        const dbPayload = campaigns.map(c => ({
          id: c.id,
          title: c.title,
          type: c.type,
          channel_handle: c.channelHandle,
          target_url: c.targetUrl,
          target_quantity: c.targetQuantity,
          completed_quantity: c.completedQuantity || 0,
          budget_total: c.budgetTotal,
          price_per_action: c.pricePerAction,
          instructions: c.instructions,
          status: c.status,
          is_boosted: c.isBoosted || false,
          created_at: c.createdAt,
          updated_at: new Date().toISOString()
        }));

        await supabaseAdmin
          .from('campaigns')
          .upsert(dbPayload, { onConflict: 'id' });
      } catch {}
    }

    return { success: true };
  } catch (err: any) {
    console.warn('Lưu chiến dịch lên Supabase:', err.message);
    return { success: false, error: err.message };
  }
}

export async function fetchCampaignsFromSupabase(): Promise<{
  success: boolean;
  data: any[];
  archivedCampaigns?: any[];
  deletedCampaignIds?: string[];
}> {
  return withFetchTimeout(
    (async () => {
      try {
        const parsed = await downloadJsonFromSyncBucket<any>(CAMPAIGNS_SYNC_PATH);
        if (parsed) {
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.campaigns) ? parsed.campaigns : null;
          if (list) {
            return {
              success: true,
              data: list,
              archivedCampaigns: Array.isArray(parsed.archivedCampaigns) ? parsed.archivedCampaigns : [],
              deletedCampaignIds: Array.isArray(parsed.deletedCampaignIds) ? parsed.deletedCampaignIds : []
            };
          }
        }
        const { data, error } = await supabaseAdmin
          .from('campaigns')
          .select('*')
          .order('updated_at', { ascending: false })
          .limit(200);
        if (!error && Array.isArray(data)) {
          const mapped = data.map((r: any) => ({
            id: r.id,
            title: r.title,
            type: r.type,
            channelHandle: r.channel_handle,
            targetUrl: r.target_url,
            targetQuantity: Number(r.target_quantity) || 10,
            completedQuantity: Number(r.completed_quantity) || 0,
            budgetTotal: r.budget_total || '',
            pricePerAction: r.price_per_action || '',
            instructions: r.instructions || '',
            status: r.status || 'running',
            isBoosted: Boolean(r.is_boosted),
            createdAt: r.created_at || 'Vừa xong'
          }));
          return { success: true, data: mapped };
        }
        return { success: false, data: [] };
      } catch {
        return { success: false, data: [] };
      }
    })(),
    4000,
    { success: false, data: [] }
  );
}

/**
 * 9. ĐỒNG BỘ & TẢI TOÀN BỘ NHIỆM VỤ CỘNG ĐỒNG LÊN/TỪ SUPABASE
 */
export async function syncTasksToSupabase(tasks: any[], livestreamTasks: any[]) {
  try {
    const payload = {
      tasks,
      livestreamTasks,
      updatedAt: new Date().toISOString()
    };

    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(TASKS_SYNC_PATH, JSON.stringify(payload), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true };
  } catch (err: any) {
    console.warn('Lưu danh sách nhiệm vụ lên Supabase:', err.message);
    return { success: false, error: err.message };
  }
}

export async function fetchTasksFromSupabase(): Promise<{
  success: boolean;
  tasks: any[];
  livestreamTasks: any[];
}> {
  return withFetchTimeout(
    (async () => {
      try {
        const parsed = await downloadJsonFromSyncBucket<{ tasks?: any[]; livestreamTasks?: any[] }>(TASKS_SYNC_PATH);
        if (parsed && (Array.isArray(parsed.tasks) || Array.isArray(parsed.livestreamTasks))) {
          return {
            success: true,
            tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
            livestreamTasks: Array.isArray(parsed.livestreamTasks) ? parsed.livestreamTasks : []
          };
        }
        return { success: false, tasks: [], livestreamTasks: [] };
      } catch {
        return { success: false, tasks: [], livestreamTasks: [] };
      }
    })(),
    4000,
    { success: false, tasks: [], livestreamTasks: [] }
  );
}

/**
 * 10. ĐỒNG BỘ HOA HỒNG & MẠNG LƯỚI AFFILIATE LÊN SUPABASE (THEO TỪNG TÀI KHOẢN + MỤC LỤC MÃ REF + NHẬT KÝ TOÀN SÀN)
 */
const REF_DIRECTORY_PATH = 'affiliate/ref_directory.json';
const GLOBAL_AFF_LEDGER_PATH = 'affiliate/global_events_ledger.json';
const userAffiliatePath = (email: string) =>
  `affiliate/by_email/${email.toLowerCase().trim().replace(/[^a-z0-9._-]/g, '_')}.json`;

async function downloadJsonFromSyncBucket<T = any>(path: string): Promise<T | null> {
  try {
    const { data, error } = await supabaseAdmin.storage.from('ava_data_sync').download(path);
    if (error || !data) return null;
    const txt = await data.text();
    return txt ? (JSON.parse(txt) as T) : null;
  } catch {
    return null;
  }
}

export async function registerRefCodeDirectoryOnSupabase(
  refCode: string,
  ownerEmail: string,
  aliases?: string[]
): Promise<{ success: boolean; conflictOwner?: string }> {
  try {
    const cleanCode = (refCode || '').trim().toUpperCase();
    const cleanEmail = (ownerEmail || '').toLowerCase().trim();
    if (!cleanCode || !cleanEmail) return { success: false };

    const dir = (await downloadJsonFromSyncBucket<Record<string, string>>(REF_DIRECTORY_PATH)) || {};
    const existingOwner = dir[cleanCode];
    if (existingOwner && existingOwner.toLowerCase().trim() !== cleanEmail) {
      return { success: false, conflictOwner: existingOwner };
    }

    dir[cleanCode] = cleanEmail;
    if (Array.isArray(aliases)) {
      aliases.forEach(a => {
        const up = (a || '').trim().toUpperCase();
        if (up && (!dir[up] || dir[up].toLowerCase().trim() === cleanEmail)) {
          dir[up] = cleanEmail;
        }
      });
    }

    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(REF_DIRECTORY_PATH, JSON.stringify(dir), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: true };
  }
}

export async function resolveSponsorEmailFromRefDirectory(refCode: string): Promise<string | null> {
  try {
    const cleanCode = (refCode || '').trim().toUpperCase();
    if (!cleanCode) return null;
    if (cleanCode.includes('@')) return cleanCode.toLowerCase();
    const dir = (await downloadJsonFromSyncBucket<Record<string, string>>(REF_DIRECTORY_PATH)) || {};
    return dir[cleanCode] ? dir[cleanCode].toLowerCase().trim() : null;
  } catch {
    return null;
  }
}

export async function syncAffiliateToSupabase(affiliateData: any, ownerEmail?: string) {
  try {
    const cleanOwner = (ownerEmail || affiliateData?.ownerEmail || '').toLowerCase().trim();
    const payload = {
      ...affiliateData,
      ownerEmail: cleanOwner || affiliateData?.ownerEmail || '',
      updatedAt: new Date().toISOString()
    };

    if (cleanOwner) {
      await supabaseAdmin.storage
        .from('ava_data_sync')
        .upload(userAffiliatePath(cleanOwner), JSON.stringify(payload), {
          contentType: 'application/json',
          upsert: true
        });
      if (payload.refCode) {
        registerRefCodeDirectoryOnSupabase(payload.refCode, cleanOwner, payload.refAliases).catch(() => {});
      }
    }

    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload('affiliate/affiliate_stats.json', JSON.stringify(payload), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true };
  } catch (err: any) {
    console.warn('Lưu dữ liệu Affiliate lên Supabase:', err.message);
    return { success: false, error: err.message };
  }
}

export async function fetchAffiliateFromSupabase(ownerEmail: string) {
  try {
    const cleanOwner = (ownerEmail || '').toLowerCase().trim();
    if (!cleanOwner) return { success: false, data: null };
    const data = await downloadJsonFromSyncBucket<any>(userAffiliatePath(cleanOwner));
    return { success: Boolean(data), data };
  } catch (err: any) {
    return { success: false, data: null, error: err.message };
  }
}

export async function appendAffiliateEventToSupabaseLedger(
  event: any,
  sponsorEmailHint?: string
): Promise<void> {
  try {
    if (!event || !event.refCode) return;

    // 1. Lưu vào sổ cái toàn sàn cho Admin Dashboard
    const globalLedger = (await downloadJsonFromSyncBucket<any[]>(GLOBAL_AFF_LEDGER_PATH)) || [];
    if (!globalLedger.some((e: any) => e.id === event.id)) {
      const nextGlobal = [event, ...globalLedger].slice(0, 400);
      await supabaseAdmin.storage
        .from('ava_data_sync')
        .upload(GLOBAL_AFF_LEDGER_PATH, JSON.stringify(nextGlobal), {
          contentType: 'application/json',
          upsert: true
        });
    }

    // 2. Xác định chính xác email người giới thiệu để ghi thẳng vào hồ sơ Affiliate của họ
    const resolvedSponsorEmail =
      (sponsorEmailHint && sponsorEmailHint.includes('@') ? sponsorEmailHint.toLowerCase().trim() : null) ||
      (await resolveSponsorEmailFromRefDirectory(event.refCode));

    if (resolvedSponsorEmail) {
      const sponsorAff = (await downloadJsonFromSyncBucket<any>(userAffiliatePath(resolvedSponsorEmail))) || {
        refCode: String(event.refCode).toUpperCase(),
        ownerEmail: resolvedSponsorEmail,
        totalClicks: 0,
        totalVisits: 0,
        totalSignups: 0,
        totalCartAdds: 0,
        totalPurchases: 0,
        availableCommissionVND: 0,
        withdrawnCommissionVND: 0,
        referralBonusCoinsTotal: 0,
        referralPendingCoins: 0,
        referralActivatedCount: 0,
        referralPendingCount: 0,
        totalCommissionVND: '0đ',
        commissionRate: '20%',
        tier: 'Bạc',
        monthlyCommission: '0đ',
        referralsList: [],
        eventsLog: []
      };

      const existingLogs = Array.isArray(sponsorAff.eventsLog) ? sponsorAff.eventsLog : [];
      if (!existingLogs.some((e: any) => e.id === event.id)) {
        sponsorAff.eventsLog = [event, ...existingLogs].slice(0, 200);
        if (event.type === 'click') sponsorAff.totalClicks = (sponsorAff.totalClicks || 0) + 1;
        if (event.type === 'visit') sponsorAff.totalVisits = (sponsorAff.totalVisits || 0) + 1;
        if (event.type === 'signup') {
          sponsorAff.totalSignups = (sponsorAff.totalSignups || 0) + 1;
          const actorEmail = (event.actorEmail || event.metadata?.email || '').toLowerCase().trim();
          const actorName = event.actorName || event.metadata?.name || (actorEmail ? actorEmail.split('@')[0] : 'Thành viên mới');
          const curRefs = Array.isArray(sponsorAff.referralsList) ? sponsorAff.referralsList : [];
          if (actorEmail && !curRefs.some((r: any) => (r.email || '').toLowerCase() === actorEmail)) {
            sponsorAff.referralsList = [
              {
                id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                name: actorName,
                handle: actorEmail,
                email: actorEmail,
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(actorName)}&background=0284C7&color=fff&bold=true`,
                joinedDate: new Date().toLocaleDateString('vi-VN'),
                tier: 'Khởi Nghiệp Cấp 1',
                earnedForYou: 'Chờ làm nhiệm vụ',
                hasCompletedTask: false,
                bonusCoins: 0,
                status: 'pending'
              },
              ...curRefs
            ];
            sponsorAff.referralPendingCount = (sponsorAff.referralPendingCount || 0) + 1;
          }
        }
        if (event.type === 'add_to_cart') sponsorAff.totalCartAdds = (sponsorAff.totalCartAdds || 0) + 1;
        if (event.type === 'purchase') {
          sponsorAff.totalPurchases = (sponsorAff.totalPurchases || 0) + 1;
          const commVnd = Number(event.commissionVND || event.metadata?.commissionVND) || 0;
          if (commVnd > 0) {
            const nextAvail = (Number(sponsorAff.availableCommissionVND) || 0) + commVnd;
            const prevTotalNum = Number(String(sponsorAff.totalCommissionVND || '0').replace(/\D/g, '')) || 0;
            sponsorAff.availableCommissionVND = nextAvail;
            sponsorAff.totalCommissionVND = `${(prevTotalNum + commVnd).toLocaleString()}đ`;
          }
        }
        sponsorAff.updatedAt = new Date().toISOString();

        await supabaseAdmin.storage
          .from('ava_data_sync')
          .upload(userAffiliatePath(resolvedSponsorEmail), JSON.stringify(sponsorAff), {
            contentType: 'application/json',
            upsert: true
          });
      }
    }
  } catch {}
}

export async function fetchGlobalAffiliateSummaryFromSupabase(): Promise<{
  eventsLog: any[];
  refDirectory: Record<string, string>;
}> {
  try {
    const [eventsLog, refDirectory] = await Promise.all([
      downloadJsonFromSyncBucket<any[]>(GLOBAL_AFF_LEDGER_PATH),
      downloadJsonFromSyncBucket<Record<string, string>>(REF_DIRECTORY_PATH)
    ]);
    return {
      eventsLog: Array.isArray(eventsLog) ? eventsLog : [],
      refDirectory: refDirectory || {}
    };
  } catch {
    return { eventsLog: [], refDirectory: {} };
  }
}

function withFetchTimeout<T>(promise: Promise<T>, ms = 4000, fallbackValue: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallbackValue), ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallbackValue);
      });
  });
}

/**
 * 11. ĐỒNG BỘ BẢN SAO LƯU MASTER SNAPSHOT TOÀN HỆ THỐNG (COMPACT & LỌC BỚT ẢNH BASE64 NẶNG)
 */
export async function syncMasterSnapshotToSupabase(snapshot: {
  user?: any;
  adminUsers?: any[];
  campaigns?: any[];
  tasks?: any[];
  livestreamTasks?: any[];
  escrowBookings?: any[];
  affiliateData?: any;
  adminData?: any;
  [key: string]: any;
}) {
  try {
    // Nén nhẹ snapshot: bỏ ảnh base64 KYC nặng và giới hạn lịch sử giao dịch để KHÔNG làm đứng main thread
    const slimUser = snapshot.user
      ? {
          ...snapshot.user,
          transactions: Array.isArray(snapshot.user.transactions) ? snapshot.user.transactions.slice(0, 30) : [],
          kycData: snapshot.user.kycData
            ? {
                ...snapshot.user.kycData,
                frontIdCardUrl: snapshot.user.kycData.frontIdCardUrl?.startsWith('data:') ? '' : snapshot.user.kycData.frontIdCardUrl,
                backIdCardUrl: snapshot.user.kycData.backIdCardUrl?.startsWith('data:') ? '' : snapshot.user.kycData.backIdCardUrl,
                selfiePhotoUrl: snapshot.user.kycData.selfiePhotoUrl?.startsWith('data:') ? '' : snapshot.user.kycData.selfiePhotoUrl
              }
            : undefined
        }
      : undefined;

    const masterPayload = {
      ...snapshot,
      user: slimUser,
      adminUsers: Array.isArray(snapshot.adminUsers) ? snapshot.adminUsers.slice(0, 150) : [],
      backupTimestamp: new Date().toISOString(),
      systemVersion: 'AVA_GROWTH_OS_3.1_TURBO'
    };

    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload('system/master_snapshot.json', JSON.stringify(masterPayload), {
        contentType: 'application/json',
        upsert: true
      });

    return { success: true };
  } catch (err: any) {
    console.warn('Lưu Master Snapshot lên Supabase:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * 12. TẢI TOÀN BỘ MASTER SNAPSHOT TỪ CLOUD (CÓ TIMEOUT 4s KHÔNG BAO GIỜ TREO MẠNG)
 */
export async function fetchMasterSnapshotFromSupabase(): Promise<{ success: boolean; data?: any; error?: string }> {
  return withFetchTimeout(
    (async () => {
      try {
        const { data, error } = await supabaseAdmin.storage
          .from('ava_data_sync')
          .download('system/master_snapshot.json');

        if (error || !data) {
          return { success: false, error: error?.message || 'Chưa có bản sao lưu trên Cloud' };
        }

        const text = await data.text();
        // Bảo vệ chống tràn RAM nếu file snapshot cũ trên cloud quá lớn (> 2MB)
        if (text.length > 2_000_000) {
          return { success: false, error: 'Snapshot quá lớn, bỏ qua để giữ tốc độ mượt' };
        }
        const parsed = JSON.parse(text);
        return { success: true, data: parsed };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    })(),
    4000,
    { success: false, error: 'Timeout tải snapshot' }
  );
}

/**
 * 13. TẢI HỒ SƠ NGƯỜI DÙNG CỤ THỂ TỪ SUPABASE CLOUD THEO EMAIL (ƯU TIÊN POSTGRES NHANH HƠN STORAGE)
 */
export async function fetchUserProfileFromSupabase(email: string): Promise<{ success: boolean; data?: any; error?: string }> {
  if (!email) return { success: false, error: 'Email trống' };
  return withFetchTimeout(
    (async () => {
      try {
        // 1. Tải song song bảng user_profiles Postgres và Storage JSON để lấy đủ danh sách đa tài khoản trên mọi thiết bị
        const cleanEmail = email.toLowerCase().replace(/[^a-zA-Z0-9_.-]/g, '_');
        const [{ data: dbData, error: dbError }, storageRes] = await Promise.all([
          supabaseAdmin.from('user_profiles').select('*').eq('email', email.toLowerCase()).single(),
          supabaseAdmin.storage.from('ava_data_sync').download(`profiles/${cleanEmail}.json`).catch(() => ({ data: null, error: null }))
        ]);

        let storageParsed: any = null;
        if (storageRes?.data) {
          try {
            const text = await storageRes.data.text();
            storageParsed = JSON.parse(text);
          } catch {}
        }

        if (dbData || storageParsed) {
          const maxNum = (...vals: any[]) => Math.max(0, ...vals.map(v => Number(v) || 0));
          const dbDep = maxNum(dbData?.deposit_coins, dbData?.depositCoins);
          const dbMis = maxNum(dbData?.mission_coins, dbData?.missionCoins);
          const dbCross = maxNum(dbData?.cross_follow_coins, dbData?.crossFollowCoins);
          const dbRawTotal = maxNum(dbData?.avalive_coins, dbData?.avaliveCoins, dbData?.coinsBalance);
          const dbTotal = Math.max(dbRawTotal, dbDep + dbMis + dbCross);

          const stDep = maxNum(storageParsed?.depositCoins);
          const stMis = maxNum(storageParsed?.missionCoins);
          const stCross = maxNum(storageParsed?.crossFollowCoins);
          const stRawTotal = maxNum(storageParsed?.avaliveCoins, storageParsed?.tokenBalance, storageParsed?.coinsBalance);
          const stTotal = Math.max(stRawTotal, stDep + stMis + stCross);

          const dbRev = Number(dbData?.walletRevision || 0);
          const stRev = Number(storageParsed?.walletRevision || 0);
          const dbTs = dbData?.updated_at ? new Date(dbData.updated_at).getTime() : 0;
          const stTs = storageParsed?.balanceUpdatedAt
            ? new Date(storageParsed.balanceUpdatedAt).getTime()
            : (storageParsed?.updated_at ? new Date(storageParsed.updated_at).getTime() : 0);

          // Nếu Storage JSON có revision cao hơn rõ ràng (đã tiêu/rút/cập nhật mới nhất) và hợp lệ -> ưu tiên Storage;
          // ngược lại nếu Postgres DB mới hơn hoặc cao hơn khi chưa có revision -> ưu tiên nguồn hợp lệ, không bao giờ xóa về 0 vô lý!
          const useStorageSnapshot = Boolean(
            storageParsed &&
            ((stRev > dbRev && (stTotal > 0 || stRev > 0)) ||
              (stRev === dbRev && (stTs > dbTs + 2000 || (stTotal >= dbTotal && dbTotal === 0))))
          );
          const useDbExplicit = Boolean(
            dbData &&
            !useStorageSnapshot &&
            ((dbRev > stRev && dbTotal > 0) || (dbTs > stTs + 2000 && dbTotal > 0))
          );

          let resolvedDeposit = useStorageSnapshot ? stDep : (useDbExplicit ? dbDep : Math.max(stDep, dbDep));
          let resolvedMission = useStorageSnapshot ? stMis : (useDbExplicit ? dbMis : Math.max(stMis, dbMis));
          let resolvedCross = useStorageSnapshot ? stCross : (useDbExplicit ? dbCross : Math.max(stCross, dbCross));
          const resolvedTotal = useStorageSnapshot
            ? stTotal
            : (useDbExplicit ? dbTotal : Math.max(resolvedDeposit + resolvedMission + resolvedCross, stTotal, dbTotal));

          // Bảo toàn phần Xu tổng chưa phân bổ (nếu có) vào Ví Nhiệm Vụ để không bao giờ mất Xu khi đổi ví!
          const gap = Math.max(0, resolvedTotal - (resolvedDeposit + resolvedMission + resolvedCross));
          if (gap > 0) {
            resolvedMission += gap;
          }

          const resolvedGrantedCoins = maxNum(storageParsed?.grantedCoinsTotal, dbData?.granted_coins_total, dbData?.grantedCoinsTotal);
          const resolvedOrders = Array.isArray(storageParsed?.myOrders) && storageParsed.myOrders.length > 0
            ? storageParsed.myOrders
            : (Array.isArray(dbData?.myOrders) ? dbData.myOrders : []);

          const merged = {
            ...(dbData || {}),
            ...(storageParsed || {}),
            avaliveCoins: resolvedTotal,
            avalive_coins: resolvedTotal,
            tokenBalance: resolvedTotal,
            depositCoins: resolvedDeposit,
            deposit_coins: resolvedDeposit,
            missionCoins: resolvedMission,
            mission_coins: resolvedMission,
            crossFollowCoins: resolvedCross,
            cross_follow_coins: resolvedCross,
            walletRevision: Math.max(dbRev, stRev),
            coinsValueVND: `${resolvedMission.toLocaleString()}đ`,
            grantedCoinsTotal: resolvedGrantedCoins,
            granted_coins_total: resolvedGrantedCoins,
            grantedPackagesTotal: maxNum(storageParsed?.grantedPackagesTotal, dbData?.grantedPackagesTotal, resolvedOrders.length),
            myOrders: resolvedOrders,
            platformAccountWallets: storageParsed?.platformAccountWallets || dbData?.platformAccountWallets,
            tiktokConnected: storageParsed?.tiktokConnected || dbData?.tiktok_connected || dbData?.tiktokConnected || '',
            facebookConnected: storageParsed?.facebookConnected || dbData?.facebook_connected || dbData?.facebookConnected || '',
            youtubeConnected: storageParsed?.youtubeConnected || dbData?.youtube_connected || dbData?.youtubeConnected || '',
          };
          return { success: true, data: merged };
        }

        return { success: false, error: dbError?.message || 'Không tìm thấy hồ sơ trên Cloud' };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    })(),
    4000,
    { success: false, error: 'Timeout tải hồ sơ' }
  );
}

/**
 * 14. TẢI TẤT CẢ HỒ SƠ NGƯỜI DÙNG TỪ SUPABASE CLOUD (TỐI ƯU 1 QUERY SIÊU NHANH — KHÔNG GÂY ĐỨNG TRANG!)
 */
export async function fetchAllProfilesFromSupabase(): Promise<{ success: boolean; data?: any[]; error?: string }> {
  try {
    const profiles: any[] = [];
    const seenEmails = new Set<string>();

    // Chỉ gọi 1 query duy nhất từ bảng Postgres user_profiles (tốc độ < 150ms, bỏ vòng lặp tải hàng trăm file JSON gây treo trình duyệt!)
    try {
      const { data: dbUsers, error: dbErr } = await supabaseAdmin
        .from('user_profiles')
        .select('*')
        .limit(200);
      if (!dbErr && dbUsers && Array.isArray(dbUsers)) {
        for (const u of dbUsers) {
          const email = (u.email || '').toLowerCase().trim();
          const name = (u.name || '').trim();
          const isGhostTest =
            email === 'tiktok_user@gmail.com' ||
            email === 'tiktok_user@tiktok.avafollow.vn' ||
            email === 'demo@avalive.vn' ||
            name.toLowerCase() === 'tiktok_user';
          if (email && email.includes('@') && name && !isGhostTest && !seenEmails.has(email)) {
            seenEmails.add(email);
            profiles.push(u);
          }
        }
      }
    } catch (_) {}

    // Chỉ fallback tối đa 15 file song song nếu bảng Postgres chưa có bản ghi nào
    if (profiles.length === 0) {
      try {
        const { data: fileList, error: listErr } = await supabaseAdmin.storage
          .from('ava_data_sync')
          .list('profiles', { limit: 15 });

        if (!listErr && fileList && Array.isArray(fileList)) {
          const jsonFiles = fileList.filter(f => f.name && f.name.endsWith('.json')).slice(0, 15);
          const downloaded = await Promise.allSettled(
            jsonFiles.map(async (file) => {
              const { data: fileData } = await supabaseAdmin.storage
                .from('ava_data_sync')
                .download(`profiles/${file.name}`);
              if (!fileData) return null;
              const text = await fileData.text();
              return JSON.parse(text);
            })
          );
          for (const res of downloaded) {
            if (res.status === 'fulfilled' && res.value) {
              const parsed = res.value;
              const email = (parsed.email || '').toLowerCase();
              if (email && !seenEmails.has(email)) {
                seenEmails.add(email);
                profiles.push(parsed);
              }
            }
          }
        }
      } catch (_) {}
    }

    return { success: true, data: profiles };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * 15. RESET TOÀN BỘ THÔNG SỐ LÀM NHIỆM VỤ CŨ VỀ 0 TRÊN SUPABASE CHO TẤT CẢ TÀI KHOẢN
 */
export async function resetAllMissionStatsOnSupabase(): Promise<void> {
  try {
    await supabaseAdmin
      .from('user_profiles')
      .update({
        mission_coins: 0,
        updated_at: new Date().toISOString()
      })
      .neq('email', '');
  } catch (_) {}
}

/**
 * 15b. HARD RESET TOÀN BỘ TÀI KHOẢN HIỆN TẠI VỀ 0 XU TRÊN SUPABASE (CHỈ TÀI KHOẢN ĐĂNG KÝ MỚI SAU NÀY MỚI ĐƯỢC CỘNG XU)
 */
export async function resetAllAccountsToZeroOnSupabase(): Promise<{ success: boolean }> {
  try {
    const nowIso = new Date().toISOString();
    // 1. Xóa dòng rác không có email nếu có
    try {
      await supabaseAdmin.from('user_profiles').delete().or('email.is.null,email.eq.');
    } catch {}

    // 2. Đưa toàn bộ số dư Xu & Affiliate về 0 cho tất cả tài khoản hiện có trong Postgres
    await supabaseAdmin
      .from('user_profiles')
      .update({
        avalive_coins: 0,
        mission_coins: 0,
        cross_follow_coins: 0,
        affiliate_balance_vnd: 0,
        updated_at: nowIso
      })
      .neq('email', '');

    // 3. Đưa toàn bộ file JSON profile trong Storage về 0 Xu và khóa flag đã nhận thưởng cũ (isNewUserBonusClaimed: true)
    try {
      const { data: fileList } = await supabaseAdmin.storage
        .from('ava_data_sync')
        .list('profiles', { limit: 200 });
      if (Array.isArray(fileList) && fileList.length > 0) {
        const jsonFiles = fileList.filter(f => f.name && f.name.endsWith('.json')).slice(0, 100);
        await Promise.allSettled(
          jsonFiles.map(async (f) => {
            const { data: fileData } = await supabaseAdmin.storage
              .from('ava_data_sync')
              .download(`profiles/${f.name}`);
            if (!fileData) return;
            const parsed = JSON.parse(await fileData.text());
            if (!parsed || !parsed.email) return;
            const resetProfile = {
              ...parsed,
              avaliveCoins: 0,
              missionCoins: 0,
              crossFollowCoins: 0,
              coinsValueVND: '0đ',
              tokenBalance: 0,
              affiliateBalanceVND: 0,
              affiliateTotalEarnedVND: 0,
              totalEarnedCoins: 0,
              grantedCoinsTotal: 0,
              grantedPackagesTotal: 0,
              purchasedPackagesCount: 0,
              completedTasksCount: 0,
              dailyTasksCompleted: 0,
              firstTaskCompleted: false,
              isNewUserBonusClaimed: true,
              legacyResetAt: nowIso,
              myOrders: []
            };
            await supabaseAdmin.storage
              .from('ava_data_sync')
              .upload(`profiles/${f.name}`, JSON.stringify(resetProfile), {
                contentType: 'application/json',
                upsert: true
              });
          })
        );
      }
    } catch {}

    return { success: true };
  } catch (err: any) {
    console.warn('Reset toàn bộ tài khoản về 0 trên Supabase:', err?.message);
    return { success: false };
  }
}

/**
 * 16. CỘNG +20.000 XU GIỚI THIỆU VÀO Ô THƯỞNG MUA GÓI (cross_follow_coins) CỦA NGƯỜI BẢO TRỢ TRÊN SUPABASE
 * CHỈ chạy sau khi người mới được giới thiệu kết nối tài khoản MXH thật & hoàn thành ít nhất 1 nhiệm vụ thật!
 */
export async function creditReferrerCrossFollowBonusOnSupabase(
  sponsorRefOrEmail: string,
  bonusCoins: number = 20000
): Promise<void> {
  try {
    const cleanRef = (sponsorRefOrEmail || '').trim();
    if (!cleanRef || bonusCoins <= 0) return;
    const lowerRef = cleanRef.toLowerCase();

    // Ưu tiên tra cứu chính xác từ ref_directory (hỗ trợ cả customRefCode & refAliases)
    const directoryEmail = lowerRef.includes('@')
      ? lowerRef
      : await resolveSponsorEmailFromRefDirectory(cleanRef);

    const { data: rows } = await supabaseAdmin
      .from('user_profiles')
      .select('email, avalive_coins, mission_coins, cross_follow_coins')
      .limit(500);

    if (rows && Array.isArray(rows)) {
      const target = rows.find((r: any) => {
        const em = (r.email || '').toLowerCase().trim();
        const prefix = em.split('@')[0];
        return (directoryEmail && em === directoryEmail.toLowerCase()) || em === lowerRef || prefix === lowerRef;
      });
      if (target?.email) {
        const curCross = Number(target.cross_follow_coins) || 0;
        const curMission = Number(target.mission_coins) || 0;
        const nextCross = curCross + bonusCoins;
        const nextTotal = curMission + nextCross;
        await supabaseAdmin
          .from('user_profiles')
          .update({
            cross_follow_coins: nextCross,
            avalive_coins: nextTotal,
            updated_at: new Date().toISOString()
          })
          .eq('email', target.email);
      }
    }
  } catch (_) {}
}

/**
 * 17. CỘNG HOA HỒNG TIẾP THỊ LIÊN KẾT (20% - 35% VNĐ) CHO NGƯỜI BẢO TRỢ TRÊN SUPABASE
 * Hỗ trợ đầy đủ cả Email, Prefix và Custom Ref Code / Ref Aliases qua ref_directory.json
 */
export async function creditReferrerAffiliateCommissionOnSupabase(
  sponsorRefOrEmail: string,
  commissionVND: number
): Promise<void> {
  try {
    const cleanRef = (sponsorRefOrEmail || '').trim();
    if (!cleanRef || commissionVND <= 0) return;
    const lowerRef = cleanRef.toLowerCase();

    const directoryEmail = lowerRef.includes('@')
      ? lowerRef
      : await resolveSponsorEmailFromRefDirectory(cleanRef);

    const { data: rows } = await supabaseAdmin
      .from('user_profiles')
      .select('email, affiliate_balance_vnd')
      .limit(500);

    if (rows && Array.isArray(rows)) {
      const target = rows.find((r: any) => {
        const em = (r.email || '').toLowerCase().trim();
        const prefix = em.split('@')[0];
        return (directoryEmail && em === directoryEmail.toLowerCase()) || em === lowerRef || prefix === lowerRef;
      });
      if (target?.email) {
        const curAff = Number(target.affiliate_balance_vnd) || 0;
        const nextAff = curAff + commissionVND;
        await supabaseAdmin
          .from('user_profiles')
          .update({
            affiliate_balance_vnd: nextAff,
            updated_at: new Date().toISOString()
          })
          .eq('email', target.email);
      }
    }
  } catch (_) {}
}

// ==============================================================================
// 10. REALTIME SYNCHRONIZATION BUS (BROADCASTCHANNEL & SUPABASE REALTIME)
// ==============================================================================

export type RealtimeEventType =
  | 'ADMIN_GRANT_COINS'
  | 'AFFILIATE_EVENT_RECORDED'
  | 'ADMIN_GRANT_PACKAGE'
  | 'ADMIN_GRANT_PERMISSIONS'
  | 'ADMIN_GRANT_FOLLOWERS'
  | 'ADMIN_UPDATE_RANK'
  | 'COMMUNITY_POSTS_SYNC'
  | 'SYSTEM_TOGGLES_SYNC'
  | 'CATALOG_SYNC'
  | 'WITHDRAWALS_SYNC'
  | 'CAMPAIGNS_TASKS_SYNC'
  | 'ADMIN_UPDATE_USER'
  | 'ADMIN_DELETE_USER'
  | 'COMMISSION_SETTINGS_UPDATED'
  | 'TASK_COMPLETED'
  | 'USER_PURCHASE_PACKAGE'
  | 'USER_PROFILE_SYNC'
  | 'USER_LOGGED_OUT'
  | 'REFERRAL_USER_JOINED'
  | 'REFERRAL_TASK_ACTIVATED'
  | 'REFERRAL_PACKAGE_COMMISSION'
  | 'MASTER_SNAPSHOT_SYNC'
  | 'FORCE_FULL_SYNC';

export interface RealtimeMessage {
  id: string;
  type: RealtimeEventType;
  senderId: string;
  timestamp: number;
  payload: any;
}

const CHANNEL_NAME = 'ava_realtime_sync_v3';
let broadcastChannel: BroadcastChannel | null = null;

try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  }
} catch (err) {
  console.warn('[RealtimeSyncBus] BroadcastChannel not supported:', err);
}

const realtimeListeners: Array<(msg: RealtimeMessage) => void> = [];

if (broadcastChannel) {
  broadcastChannel.onmessage = (event: MessageEvent) => {
    if (event.data && event.data.type) {
      realtimeListeners.forEach((fn) => {
        try {
          fn(event.data);
        } catch (e) {
          console.error('[RealtimeSyncBus] Listener error:', e);
        }
      });
    }
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'ava_realtime_event_signal' && e.newValue) {
      try {
        const msg: RealtimeMessage = JSON.parse(e.newValue);
        realtimeListeners.forEach((fn) => {
          try {
            fn(msg);
          } catch (err) {
            console.error('[RealtimeSyncBus] Storage event error:', err);
          }
        });
      } catch {}
    }
  });
}

export function subscribeToRealtimeEvents(callback: (msg: RealtimeMessage) => void): () => void {
  realtimeListeners.push(callback);
  return () => {
    const idx = realtimeListeners.indexOf(callback);
    if (idx >= 0) realtimeListeners.splice(idx, 1);
  };
}

export function broadcastRealtimeEvent(type: RealtimeEventType, payload: any): void {
  const msg: RealtimeMessage = {
    id: `rt_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    type,
    senderId: typeof window !== 'undefined' ? (localStorage.getItem('ava_user_email') || 'system') : 'system',
    timestamp: Date.now(),
    payload
  };

  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(msg);
    } catch {}
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('ava_realtime_event_signal', JSON.stringify(msg));
    } catch {}
  }

  try {
    const channel = supabase.channel('public:ava_live_events');
    channel.send({
      type: 'broadcast',
      event: 'app_event',
      payload: msg
    }).catch(() => {});
  } catch {}
}

export function initSupabaseRealtimeListener(onEventReceived: (msg: RealtimeMessage) => void) {
  try {
    const channel = supabase.channel('public:ava_live_events');
    channel
      .on('broadcast', { event: 'app_event' }, ({ payload }) => {
        if (payload && payload.type) {
          onEventReceived(payload as RealtimeMessage);
        }
      })
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {}
    };
  } catch (err) {
    console.warn('[RealtimeSyncBus] Supabase Realtime subscription error:', err);
    return () => {};
  }
}

// ==============================================================================
// 11. XÓA TÀI KHOẢN THEO LỆNH ADMIN + LƯU TRỮ BÀI ĐĂNG CỘNG ĐỒNG & CẤU HÌNH TRÊN SUPABASE
// ==============================================================================

/**
 * Xóa vĩnh viễn 1 tài khoản khỏi Supabase Postgres & Storage (CHỈ chạy khi Admin bấm Xóa)
 */
export async function deleteProfileFromSupabase(email: string): Promise<{ success: boolean }> {
  try {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail) return { success: false };

    try {
      await supabaseAdmin.from('user_profiles').delete().eq('email', cleanEmail);
    } catch {}

    try {
      const storageKey = `profiles/${cleanEmail.replace(/[^a-z0-9._-]/g, '_')}.json`;
      await supabaseAdmin.storage.from('ava_data_sync').remove([storageKey]);
    } catch {}

    return { success: true };
  } catch (err: any) {
    console.warn('Xóa hồ sơ trên Supabase:', err?.message);
    return { success: false };
  }
}

const COMMUNITY_POSTS_SYNC_PATH = 'community/posts.json';
const SYSTEM_TOGGLES_SYNC_PATH = 'settings/system_toggles.json';

/**
 * Lưu toàn bộ bài đăng Cộng Đồng & trạng thái Kiểm Duyệt lên Supabase (không mất khi deploy/reload)
 */
export async function syncCommunityPostsToSupabase(posts: any[]): Promise<{ success: boolean }> {
  try {
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(COMMUNITY_POSTS_SYNC_PATH, JSON.stringify({ posts, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch (err: any) {
    console.warn('Lưu bài đăng cộng đồng lên Supabase:', err?.message);
    return { success: false };
  }
}

export async function fetchCommunityPostsFromSupabase(): Promise<{ success: boolean; data: any[] }> {
  try {
    const parsed = await downloadJsonFromSyncBucket<{ posts?: any[] }>(COMMUNITY_POSTS_SYNC_PATH);
    if (parsed && Array.isArray(parsed.posts)) {
      return { success: true, data: parsed.posts };
    }
    return { success: false, data: [] };
  } catch {
    return { success: false, data: [] };
  }
}

/**
 * Lưu trạng thái công tắc Admin (Ẩn Gói Tăng Trưởng, Ẩn Kho App Kiếm Tiền, Ẩn KOC/KYC) lên Supabase
 */
export async function syncSystemTogglesToSupabase(toggles: {
  isGrowthPackagesHidden: boolean;
  isKocEscrowKycHidden: boolean;
  isAppMarketplaceHidden?: boolean;
  isAppDaVuTruHidden?: boolean;
  hiddenPremiumAppIds?: string[];
}): Promise<{ success: boolean }> {
  try {
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(
        SYSTEM_TOGGLES_SYNC_PATH,
        JSON.stringify({ ...toggles, updatedAt: new Date().toISOString() }),
        { contentType: 'application/json', upsert: true }
      );
    return { success: true };
  } catch (err: any) {
    console.warn('Lưu cấu hình hệ thống lên Supabase:', err?.message);
    return { success: false };
  }
}

export async function fetchSystemTogglesFromSupabase(): Promise<{
  success: boolean;
  data?: {
    isGrowthPackagesHidden?: boolean;
    isKocEscrowKycHidden?: boolean;
    isAppMarketplaceHidden?: boolean;
    isAppDaVuTruHidden?: boolean;
    hiddenPremiumAppIds?: string[];
  };
}> {
  try {
    const parsed = await downloadJsonFromSyncBucket<{
      isGrowthPackagesHidden?: boolean;
      isKocEscrowKycHidden?: boolean;
      isAppMarketplaceHidden?: boolean;
      isAppDaVuTruHidden?: boolean;
      hiddenPremiumAppIds?: string[];
    }>(SYSTEM_TOGGLES_SYNC_PATH);
    if (parsed) {
      return { success: true, data: parsed };
    }
    return { success: false };
  } catch {
    return { success: false };
  }
}

const CATALOG_GROWTH_PATH = 'catalog/growth_services.json';
const CATALOG_APPS_PATH = 'catalog/software_apps.json';

export async function syncGrowthCatalogToSupabase(items: any[]): Promise<{ success: boolean }> {
  try {
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(CATALOG_GROWTH_PATH, JSON.stringify({ items, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchGrowthCatalogFromSupabase(): Promise<{ success: boolean; data: any[] }> {
  try {
    const parsed = await downloadJsonFromSyncBucket<{ items?: any[] }>(CATALOG_GROWTH_PATH);
    if (parsed && Array.isArray(parsed.items)) return { success: true, data: parsed.items };
    return { success: false, data: [] };
  } catch {
    return { success: false, data: [] };
  }
}

export async function syncSoftwareAppsCatalogToSupabase(items: any[]): Promise<{ success: boolean }> {
  try {
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(CATALOG_APPS_PATH, JSON.stringify({ items, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchSoftwareAppsCatalogFromSupabase(): Promise<{ success: boolean; data: any[] }> {
  try {
    const parsed = await downloadJsonFromSyncBucket<{ items?: any[] }>(CATALOG_APPS_PATH);
    if (parsed && Array.isArray(parsed.items)) return { success: true, data: parsed.items };
    return { success: false, data: [] };
  } catch {
    return { success: false, data: [] };
  }
}

const WITHDRAWALS_SYNC_PATH = 'settings/withdrawals.json';

export async function syncWithdrawalsToSupabase(withdrawals: any[]): Promise<{ success: boolean }> {
  try {
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(WITHDRAWALS_SYNC_PATH, JSON.stringify({ withdrawals, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchWithdrawalsFromSupabase(): Promise<{ success: boolean; data: any[] }> {
  try {
    const parsed = await downloadJsonFromSyncBucket<{ withdrawals?: any[] }>(WITHDRAWALS_SYNC_PATH);
    if (parsed && Array.isArray(parsed.withdrawals)) return { success: true, data: parsed.withdrawals };
    return { success: false, data: [] };
  } catch {
    return { success: false, data: [] };
  }
}

const AI_VERIFICATION_LEDGER_PATH = 'ai_agent/immutable_verification_ledger.json';
const COMPLETED_ACTIONS_DIR = 'completed_actions';

function sanitizeEmailPathSegment(email: string): string {
  return (email || '').toLowerCase().trim().replace(/[^a-z0-9._-]/g, '_');
}

export async function appendAiVerificationRecordToSupabase(entry: any): Promise<{ success: boolean }> {
  try {
    if (!entry || !entry.id) return { success: false };
    const existing = await downloadJsonFromSyncBucket<{ records?: any[] }>(AI_VERIFICATION_LEDGER_PATH);
    const prevList = Array.isArray(existing?.records) ? existing.records : [];
    if (prevList.some((r: any) => r && r.id === entry.id)) {
      return { success: true };
    }
    const merged = [entry, ...prevList].slice(0, 2000);
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(AI_VERIFICATION_LEDGER_PATH, JSON.stringify({ records: merged, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchAiVerificationLedgerFromSupabase(): Promise<{ success: boolean; data: any[] }> {
  return withFetchTimeout(
    (async () => {
      try {
        const parsed = await downloadJsonFromSyncBucket<{ records?: any[] }>(AI_VERIFICATION_LEDGER_PATH);
        if (parsed && Array.isArray(parsed.records)) return { success: true, data: parsed.records };
        return { success: false, data: [] };
      } catch {
        return { success: false, data: [] };
      }
    })(),
    4000,
    { success: false, data: [] }
  );
}

export async function deleteAiVerificationRecordFromSupabase(recordId: string, actorEmail: string, isAdmin: boolean): Promise<{ success: boolean }> {
  try {
    if (!recordId) return { success: false };
    const existing = await downloadJsonFromSyncBucket<{ records?: any[] }>(AI_VERIFICATION_LEDGER_PATH);
    const prevList = Array.isArray(existing?.records) ? existing.records : [];
    const cleanActor = (actorEmail || '').toLowerCase().trim();
    const filtered = prevList.filter((r: any) => {
      if (!r || r.id !== recordId) return true;
      const owner = String(r.userEmail || '').toLowerCase().trim();
      if (isAdmin || (cleanActor && owner === cleanActor)) return false;
      return true;
    });
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(AI_VERIFICATION_LEDGER_PATH, JSON.stringify({ records: filtered, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function syncUserCompletedActionsToSupabase(email: string, actionsMap: Record<string, any>): Promise<{ success: boolean }> {
  try {
    const seg = sanitizeEmailPathSegment(email);
    if (!seg || !actionsMap || typeof actionsMap !== 'object') return { success: false };
    const path = `${COMPLETED_ACTIONS_DIR}/${seg}.json`;
    // Merge-only: keep existing cloud completed records unless replaced by newer/fuller history for same taskId
    const existing = await downloadJsonFromSyncBucket<{ actions?: Record<string, any> }>(path);
    const merged: Record<string, any> = { ...(existing?.actions || {}) };
    Object.entries(actionsMap).forEach(([taskId, val]) => {
      if (!val || typeof val !== 'object') return;
      const prev = merged[taskId] || {};
      merged[taskId] = {
        ...prev,
        ...val,
        viewed: Boolean(prev.viewed || val.viewed),
        followed: Boolean(prev.followed || val.followed),
        liked: Boolean(prev.liked || val.liked),
        commented: Boolean(prev.commented || val.commented),
        shared: Boolean(prev.shared || val.shared),
        bookmarked: Boolean(prev.bookmarked || val.bookmarked),
        completedFullTask: Boolean(prev.completedFullTask || val.completedFullTask),
        coinsEarned: Math.max(Number(prev.coinsEarned) || 0, Number(val.coinsEarned) || 0)
      };
    });
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(path, JSON.stringify({ actions: merged, updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchUserCompletedActionsFromSupabase(email: string): Promise<{ success: boolean; data: Record<string, any> }> {
  return withFetchTimeout(
    (async () => {
      try {
        const seg = sanitizeEmailPathSegment(email);
        if (!seg) return { success: false, data: {} };
        const parsed = await downloadJsonFromSyncBucket<{ actions?: Record<string, any> }>(`${COMPLETED_ACTIONS_DIR}/${seg}.json`);
        if (parsed && parsed.actions && typeof parsed.actions === 'object') {
          return { success: true, data: parsed.actions };
        }
        return { success: false, data: {} };
      } catch {
        return { success: false, data: {} };
      }
    })(),
    4000,
    { success: false, data: {} }
  );
}

const LIFETIME_CHANNEL_LOCKS_DIR = 'lifetime_channel_locks';

export async function syncLifetimeChannelLocksToSupabase(
  actorKey: string,
  locks: Array<{
    platform?: string;
    canonicalHandle: string;
    targetUrl?: string;
    status: 'followed' | 'revoked_unfollowed';
    firstFollowedAt: string;
    revokedAt?: string;
    deviceId?: string;
    actorEmail?: string;
    actorHandle?: string;
    reason?: string;
  }>
): Promise<{ success: boolean }> {
  try {
    const seg = sanitizeEmailPathSegment(actorKey);
    if (!seg || !Array.isArray(locks)) return { success: false };
    const path = `${LIFETIME_CHANNEL_LOCKS_DIR}/${seg}.json`;
    const existing = await downloadJsonFromSyncBucket<{ locks?: any[] }>(path);
    const mergedMap = new Map<string, any>();
    for (const oldRec of existing?.locks || []) {
      if (!oldRec?.canonicalHandle) continue;
      const k = `${String(oldRec.platform || 'any').toLowerCase()}:${String(oldRec.canonicalHandle).toLowerCase()}`;
      mergedMap.set(k, oldRec);
    }
    for (const rec of locks) {
      if (!rec?.canonicalHandle) continue;
      const k = `${String(rec.platform || 'any').toLowerCase()}:${String(rec.canonicalHandle).toLowerCase()}`;
      const prev = mergedMap.get(k);
      mergedMap.set(k, {
        ...prev,
        ...rec,
        status: prev?.status === 'revoked_unfollowed' || rec.status === 'revoked_unfollowed' ? 'revoked_unfollowed' : 'followed',
        firstFollowedAt: prev?.firstFollowedAt || rec.firstFollowedAt,
        revokedAt: rec.revokedAt || prev?.revokedAt
      });
    }
    await supabaseAdmin.storage
      .from('ava_data_sync')
      .upload(path, JSON.stringify({ locks: Array.from(mergedMap.values()), updatedAt: new Date().toISOString() }), {
        contentType: 'application/json',
        upsert: true
      });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function fetchLifetimeChannelLocksFromSupabase(actorKey: string): Promise<{ success: boolean; locks: any[] }> {
  return withFetchTimeout(
    (async () => {
      try {
        const seg = sanitizeEmailPathSegment(actorKey);
        if (!seg) return { success: false, locks: [] };
        const parsed = await downloadJsonFromSyncBucket<{ locks?: any[] }>(`${LIFETIME_CHANNEL_LOCKS_DIR}/${seg}.json`);
        if (parsed && Array.isArray(parsed.locks)) {
          return { success: true, locks: parsed.locks };
        }
        return { success: false, locks: [] };
      } catch {
        return { success: false, locks: [] };
      }
    })(),
    4000,
    { success: false, locks: [] }
  );
}

