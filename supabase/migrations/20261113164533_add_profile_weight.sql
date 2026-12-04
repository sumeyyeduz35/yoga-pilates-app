-- Kullanıcı profiline isteğe bağlı kilo bilgisi ekle.
-- Kalori hesaplamasında kullanılacak.

alter table public.profiles
add column weight_kg numeric(5,2);

-- Girilen kilo değerinin geçerli aralıkta olmasını sağla.
-- NULL değerine izin verilir.

alter table public.profiles
add constraint profiles_weight_kg_check
check (
  weight_kg is null
  or weight_kg between 20 and 500
);

-- Sütunun amacını belgele.

comment on column public.profiles.weight_kg is
  'Optional body weight in kilograms used for estimated activity calorie calculations.';