-- =========================================================
-- Tracking: Activity Types Seed
-- =========================================================

-- 1. Main Activity Types

insert into public.activity_types (
  name,
  slug,
  discipline_id,
  is_active,
  sort_order
)
values
  (
    'Yürüyüş',
    'walking',
    null,
    true,
    1
  ),
  (
    'Koşu',
    'running',
    null,
    true,
    2
  ),
  (
    'Bisiklet',
    'cycling',
    null,
    true,
    3
  ),
  (
    'Yüzme',
    'swimming',
    null,
    true,
    4
  ),
  (
    'Yoga',
    'yoga',
    (
      select id
      from public.disciplines
      where slug = 'yoga'
    ),
    true,
    5
  ),
  (
    'Pilates',
    'pilates',
    (
      select id
      from public.disciplines
      where slug = 'pilates'
    ),
    true,
    6
  ),
  (
    'Reformer',
    'reformer',
    (
      select id
      from public.disciplines
      where slug = 'reformer'
    ),
    true,
    7
  ),
  (
    'Fitness',
    'fitness',
    null,
    true,
    8
  ),
  (
    'Dans',
    'dancing',
    null,
    true,
    9
  ),
  (
    'Esneme',
    'stretching',
    null,
    true,
    10
  ),
  (
    'Diğer',
    'other',
    null,
    true,
    11
  )
on conflict (slug) do nothing;

-- 2. Yoga, Pilates and Reformer Subtypes

insert into public.activity_types (
  name,
  slug,
  parent_id,
  discipline_id,
  is_active,
  sort_order
)
select
  subtype.name,
  subtype.slug,
  parent.id,
  parent.discipline_id,
  true,
  subtype.sort_order
from (
  values
    -- Yoga
    ('Esneklik', 'yoga-flexibility', 'yoga', 1),
    ('Denge', 'yoga-balance', 'yoga', 2),
    ('Rahatlama', 'yoga-relaxation', 'yoga', 3),

    -- Pilates
    ('Merkez Bölge', 'pilates-core', 'pilates', 1),
    ('Mobilite', 'pilates-mobility', 'pilates', 2),
    ('Tüm Vücut', 'pilates-full-body', 'pilates', 3),

    -- Reformer
    ('Merkez Bölge', 'reformer-core', 'reformer', 1),
    ('Üst Vücut', 'reformer-upper-body', 'reformer', 2),
    ('Alt Vücut', 'reformer-lower-body', 'reformer', 3)
) as subtype (
  name,
  slug,
  parent_slug,
  sort_order
)
join public.activity_types parent
  on parent.slug = subtype.parent_slug
on conflict (slug) do nothing;

-- 3. General Activity Subtypes

insert into public.activity_types (
  name,
  slug,
  parent_id,
  discipline_id,
  is_active,
  sort_order
)
select
  subtype.name,
  subtype.slug,
  parent.id,
  parent.discipline_id,
  true,
  subtype.sort_order
from (
  values
    -- Walking
    ('Normal Yürüyüş', 'walking-normal', 'walking', 1),
    ('Tempolu Yürüyüş', 'walking-brisk', 'walking', 2),
    ('Doğa Yürüyüşü', 'walking-hiking', 'walking', 3),
    ('Koşu Bandında Yürüyüş', 'walking-treadmill', 'walking', 4),

    -- Running
    ('Hafif Tempo Koşu', 'running-jogging', 'running', 1),
    ('Normal Tempo Koşu', 'running-normal', 'running', 2),
    ('Koşu Bandında Koşu', 'running-treadmill', 'running', 3),

    -- Cycling
    ('Açık Hava Bisikleti', 'cycling-outdoor', 'cycling', 1),
    ('Sabit Bisiklet', 'cycling-stationary', 'cycling', 2),
    ('Dağ Bisikleti', 'cycling-mountain', 'cycling', 3),

    -- Swimming
    ('Serbest Stil', 'swimming-freestyle', 'swimming', 1),
    ('Kurbağalama', 'swimming-breaststroke', 'swimming', 2),
    ('Sırtüstü', 'swimming-backstroke', 'swimming', 3),
    ('Kelebek', 'swimming-butterfly', 'swimming', 4),

    -- Fitness
    ('Ağırlık Antrenmanı', 'fitness-weight-training', 'fitness', 1),
    ('Vücut Ağırlığı Antrenmanı', 'fitness-bodyweight', 'fitness', 2),
    ('HIIT', 'fitness-hiit', 'fitness', 3),
    ('Devre Antrenmanı', 'fitness-circuit', 'fitness', 4),
    ('Kardiyo', 'fitness-cardio', 'fitness', 5),

    -- Dancing
    ('Genel Dans', 'dancing-general', 'dancing', 1),
    ('Aerobik Dans', 'dancing-aerobic', 'dancing', 2),
    ('Zumba', 'dancing-zumba', 'dancing', 3),

    -- Stretching
    ('Statik Esneme', 'stretching-static', 'stretching', 1),
    ('Dinamik Esneme', 'stretching-dynamic', 'stretching', 2)

) as subtype (
  name,
  slug,
  parent_slug,
  sort_order
)
join public.activity_types parent
  on parent.slug = subtype.parent_slug
on conflict (slug) do nothing;

-- 4. Yoga, Pilates and Reformer MET Values

-- Yoga: General Yoga reference.
-- 2024 Adult Compendium, activity code 02175.
-- Applied as a general estimate to application subtypes.

update public.activity_types
set
  met_light = 2.30,
  met_moderate = 2.30,
  met_vigorous = 2.30,
  met_source = '2024 Adult Compendium | 02175 | General Yoga reference'
where slug in (
  'yoga',
  'yoga-flexibility',
  'yoga-balance',
  'yoga-relaxation'
);


-- Pilates: General Pilates reference.
-- 2024 Adult Compendium, activity code 02105.
-- Applied as a general estimate to application subtypes.

update public.activity_types
set
  met_light = 2.80,
  met_moderate = 2.80,
  met_vigorous = 2.80,
  met_source = '2024 Adult Compendium | 02105 | General Pilates reference'
where slug in (
  'pilates',
  'pilates-core',
  'pilates-mobility',
  'pilates-full-body'
);


-- Reformer: Application-specific fixed estimate.
-- Not a direct 2024 Adult Compendium reference.

update public.activity_types
set
  met_light = 2.50,
  met_moderate = 2.50,
  met_vigorous = 2.50,
  met_source = 'Application estimate | Reformer | Fixed 2.5 MET'
where slug in (
  'reformer',
  'reformer-core',
  'reformer-upper-body',
  'reformer-lower-body'
);

-- 5. Walking and Running MET Values

update public.activity_types as activity
set
  met_light = reference.met_light,
  met_moderate = reference.met_moderate,
  met_vigorous = reference.met_vigorous,
  met_source = reference.met_source
from (
  values

    -- Walking

    (
      'walking',
      2.80, 3.80, 4.80,
      '2024 Adult Compendium | 17152, 17190, 17200'
    ),
    (
      'walking-normal',
      2.80, 3.00, 3.80,
      '2024 Adult Compendium | 17152, 17170, 17190'
    ),
    (
      'walking-brisk',
      3.80, 4.80, 5.50,
      '2024 Adult Compendium | 17190, 17200, 17220'
    ),
    (
      'walking-hiking',
      3.80, 5.30, 6.00,
      '2024 Adult Compendium | 17081, 17082, 17080'
    ),
    (
      'walking-treadmill',
      3.00, 3.80, 5.80,
      '2024 Adult Compendium | 17349, 17355, 17361 | 0% grade'
    ),

    -- Running

    (
      'running',
      6.50, 8.50, 11.00,
      '2024 Adult Compendium | 12028, 12030, 12070'
    ),
    (
      'running-jogging',
      6.50, 7.50, 7.80,
      '2024 Adult Compendium | 12028, 12020, 12029'
    ),
    (
      'running-normal',
      8.50, 9.30, 11.00,
      '2024 Adult Compendium | 12030, 12050, 12070'
    ),
    (
      'running-treadmill',
      6.50, 8.50, 11.00,
      '2024 Adult Compendium | 12028, 12030, 12070 | General running proxy'
    )

) as reference (
  slug,
  met_light,
  met_moderate,
  met_vigorous,
  met_source
)
where activity.slug = reference.slug;

-- 6. Cycling and Swimming MET Values

update public.activity_types as activity
set
  met_light = reference.met_light,
  met_moderate = reference.met_moderate,
  met_vigorous = reference.met_vigorous,
  met_source = reference.met_source
from (
  values

    -- Cycling

    (
      'cycling',
      4.30, 7.00, 9.00,
      '2024 Adult Compendium | 01015, 01016, 01017'
    ),
    (
      'cycling-outdoor',
      6.80, 8.00, 10.00,
      '2024 Adult Compendium | 01020, 01030, 01040'
    ),
    (
      'cycling-stationary',
      4.00, 6.80, 10.80,
      '2024 Adult Compendium | 01214, 01224, 01236'
    ),
    (
      'cycling-mountain',
      5.80, 8.50, 14.00,
      '2024 Adult Compendium | 01013, 01009, 01003 | Dirt road proxy for light effort'
    ),

    -- Swimming

    (
      'swimming',
      6.00, 8.00, 9.80,
      '2024 Adult Compendium | 18310, 18290, 18230 | General swimming estimates'
    ),
    (
      'swimming-freestyle',
      5.80, 8.00, 9.80,
      '2024 Adult Compendium | 18240, 18290, 18230'
    ),
    (
      'swimming-breaststroke',
      5.30, 5.30, 10.30,
      '2024 Adult Compendium | 18265, 18265, 18260 | Two reference levels'
    ),
    (
      'swimming-backstroke',
      4.80, 4.80, 9.50,
      '2024 Adult Compendium | 18255, 18255, 18250 | Two reference levels'
    ),
    (
      'swimming-butterfly',
      13.80, 13.80, 13.80,
      '2024 Adult Compendium | 18270 | Fixed general reference'
    )

) as reference (
  slug,
  met_light,
  met_moderate,
  met_vigorous,
  met_source
)
where activity.slug = reference.slug;

-- 7. Fitness MET Values

update public.activity_types as activity
set
  met_light = reference.met_light,
  met_moderate = reference.met_moderate,
  met_vigorous = reference.met_vigorous,
  met_source = reference.met_source
from (
  values

    -- General Fitness

    (
      'fitness',
      3.80, 5.50, 7.80,
      '2024 Adult Compendium | 02064, 02060, 02062 | General fitness proxies'
    ),

    -- Weight Training

    (
      'fitness-weight-training',
      3.50, 5.00, 6.00,
      '2024 Adult Compendium | 02054, 02052, 02050 | Relative effort mapping'
    ),

    -- Bodyweight Training

    (
      'fitness-bodyweight',
      2.80, 3.80, 7.50,
      '2024 Adult Compendium | 02024, 02022, 02020'
    ),

    -- High Intensity Interval Training

    (
      'fitness-hiit',
      7.00, 7.00, 11.00,
      '2024 Adult Compendium | 02210, 02210, 02214 | Two reference levels'
    ),

    -- Circuit Training

    (
      'fitness-circuit',
      3.50, 5.00, 7.50,
      '2024 Adult Compendium | 02034, 02035, 02040'
    ),

    -- Cardio

    (
      'fitness-cardio',
      4.00, 5.00, 9.00,
      '2024 Adult Compendium | 02143, 02048, 02049 | Cardio proxies'
    )

) as reference (
  slug,
  met_light,
  met_moderate,
  met_vigorous,
  met_source
)
where activity.slug = reference.slug;

-- 8. Dancing, Stretching and Other MET Values

update public.activity_types as activity
set
  met_light = reference.met_light,
  met_moderate = reference.met_moderate,
  met_vigorous = reference.met_vigorous,
  met_source = reference.met_source
from (
  values

    -- Dancing

    (
      'dancing',
      3.00, 5.00, 9.80,
      '2024 Adult Compendium | 03040, 03033, 03031 | General dancing proxies'
    ),
    (
      'dancing-general',
      3.00, 5.00, 9.80,
      '2024 Adult Compendium | 03040, 03033, 03031 | Relative effort mapping'
    ),
    (
      'dancing-aerobic',
      4.80, 4.80, 8.00,
      '2024 Adult Compendium | 02005, 02005, 02006 | Two reference levels'
    ),
    (
      'dancing-zumba',
      5.50, 6.50, 6.50,
      '2024 Adult Compendium | 02315, 02310, 02310 | Home video and group class proxies'
    ),

    -- Stretching

    (
      'stretching',
      2.30, 2.30, 2.30,
      '2024 Adult Compendium | 02101 | General mild stretching reference'
    ),
    (
      'stretching-static',
      2.30, 2.30, 2.30,
      '2024 Adult Compendium | 02101 | Mild stretching proxy'
    ),
    (
      'stretching-dynamic',
      2.30, 2.30, 2.30,
      'Application estimate | Based on 2024 Adult Compendium 02101 | Dynamic stretching proxy'
    ),

    -- Other

    (
      'other',
      null::numeric,
      null::numeric,
      null::numeric,
      'No reference MET available'
    )

) as reference (
  slug,
  met_light,
  met_moderate,
  met_vigorous,
  met_source
)
where activity.slug = reference.slug;