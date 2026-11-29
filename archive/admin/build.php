<?php
/**
 * Static Site Generator & IndexNow Notifier
 * Rebuilds pre-rendered HTML sections, JSON-LD graphs, Markdown twins,
 * llms-full.txt, and sitemap.xml from data/data.json whenever saved in Admin.
 */

if (!defined('PROJECT_ROOT')) {
    define('PROJECT_ROOT', dirname(__DIR__));
}

function build_esc(string $str): string {
    return htmlspecialchars($str, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function build_xml_esc(string $str): string {
    return htmlspecialchars($str, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

function build_slug(string $value): string {
    $slug = strtolower(trim($value));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim((string)$slug, '-');
    return $slug !== '' ? $slug : 'project';
}

function build_image_dims(string $relPath, int $fallbackW = 200, int $fallbackH = 200): array {
    $clean = ltrim(str_replace(['../', './'], '', $relPath), '/');
    if ($clean === '' || str_ends_with(strtolower($clean), '.svg')) {
        return [$fallbackW, $fallbackH, false];
    }
    $fullPath = PROJECT_ROOT . '/' . $clean;
    if (is_file($fullPath)) {
        $info = @getimagesize($fullPath);
        if (is_array($info) && !empty($info[0]) && !empty($info[1])) {
            return [(int)$info[0], (int)$info[1], true];
        }
    }
    return [$fallbackW, $fallbackH, true];
}

function build_replace_block(string $html, string $startMarker, string $endMarker, string $replacement): string {
    $startPos = strpos($html, $startMarker);
    if ($startPos === false) {
        return $html;
    }
    $endPos = strpos($html, $endMarker, $startPos + strlen($startMarker));
    if ($endPos === false) {
        return $html;
    }
    return substr($html, 0, $startPos) . $replacement . substr($html, $endPos + strlen($endMarker));
}

function build_replace_tag_inner(string $html, string $openTag, string $closeTag, string $innerHtml): string {
    $startPos = strpos($html, $openTag);
    if ($startPos === false) {
        return $html;
    }
    $contentStart = $startPos + strlen($openTag);
    $endPos = strpos($html, $closeTag, $contentStart);
    if ($endPos === false) {
        return $html;
    }
    return substr($html, 0, $contentStart) . $innerHtml . substr($html, $endPos);
}

function build_schema_item(array $p, int $position, string $baseUrl = 'https://zenithkandel.com.np'): array {
    $slug = build_slug((string)($p['slug'] ?? $p['id'] ?? $p['title'] ?? ''));
    $title = (string)($p['title'] ?? 'Untitled');
    $desc = (string)($p['description'] ?? '');
    $year = (string)($p['year'] ?? '2025');
    $chips = is_array($p['chips'] ?? null) ? $p['chips'] : [];
    $category = (string)($p['category'] ?? '');
    $tag = (string)($p['tag'] ?? '');
    $url = $baseUrl . '/projects/#' . $slug;
    $itemId = $url;
    $author = ['@id' => $baseUrl . '/#person'];

    $isCode = !empty($p['githubUrl']) || str_contains(strtolower($category . ' ' . $tag), 'web') || str_contains(strtolower($category), 'civic') || str_contains(strtolower($category), 'transit');

    if ($isCode) {
        $langs = [];
        foreach ($chips as $chip) {
            $lc = strtolower((string)$chip);
            if (in_array($lc, ['php', 'javascript', 'typescript', 'python', 'c', 'c++'], true)) {
                $langs[] = $chip;
            } elseif ($lc === 'mysql' || $lc === 'postgresql') {
                $langs[] = 'SQL';
            }
        }
        $langs = array_values(array_unique($langs));
        $item = [
            '@type' => 'SoftwareSourceCode',
            '@id' => $itemId,
            'name' => $title,
            'description' => $desc,
        ];
        if (count($langs) === 1) {
            $item['programmingLanguage'] = $langs[0];
        } elseif (count($langs) > 1) {
            $item['programmingLanguage'] = $langs;
        }
        $item['keywords'] = implode(', ', array_filter(array_merge([$category], $chips)));
        $item['dateCreated'] = $year;
        $item['author'] = $author;
        $item['url'] = $url;
    } else {
        $genre = $category !== '' ? $category : 'Engineering and Hardware';
        if (str_contains(strtolower($category), 'security')) {
            $genre = 'Security vulnerability disclosure';
        } elseif (str_contains(strtolower($tag), 'rf')) {
            $genre = 'Hardware and off-grid emergency communication';
        } elseif (str_contains(strtolower($tag), 'agriculture')) {
            $genre = 'IoT and precision agriculture';
        } elseif (str_contains(strtolower($category), 'edtech')) {
            $genre = 'RFID and education technology';
        }
        $item = [
            '@type' => 'CreativeWork',
            '@id' => $itemId,
            'name' => $title,
            'genre' => $genre,
            'description' => $desc,
            'keywords' => implode(', ', $chips),
            'dateCreated' => $year,
        ];
        $cover = (string)($p['coverImage'] ?? $p['image'] ?? $p['illustration'] ?? '');
        [$w, $h, $isRaster] = build_image_dims($cover);
        if ($isRaster && $cover !== '') {
            $imgUrl = $baseUrl . '/' . ltrim($cover, '/');
            $item['image'] = [
                '@type' => 'ImageObject',
                'url' => $imgUrl,
                'contentUrl' => $imgUrl,
                'width' => $w,
                'height' => $h,
                'creator' => $author,
                'creditText' => 'Zenith Kandel',
            ];
        }
        $item['author'] = $author;
        $item['url'] = $url;
    }

    return [
        '@type' => 'ListItem',
        'position' => $position,
        'item' => $item,
    ];
}

function build_index_html(array $data, string $isoNow): bool {
    $path = PROJECT_ROOT . '/index.html';
    if (!is_file($path)) {
        return false;
    }
    $html = file_get_contents($path);
    if ($html === false) {
        return false;
    }

    $hero = $data['hero'] ?? [];
    $about = $data['about'] ?? [];
    $work = $data['work'] ?? [];
    $stack = $data['stack'] ?? [];
    $research = $data['research'] ?? [];
    $contact = $data['contact'] ?? [];

    // 1. Hero section
    $chip = build_esc((string)($hero['chip'] ?? ''));
    $loc = build_esc((string)($hero['location'] ?? 'Kathmandu, Nepal'));
    $clockAria = build_esc((string)($hero['clockAriaLabel'] ?? 'Current time in Kathmandu'));
    $first = build_esc((string)($hero['firstName'] ?? 'Zenith'));
    $last = build_esc((string)($hero['lastName'] ?? 'Kandel'));
    $sub = build_esc((string)($hero['subtitle'] ?? ''));
    $cta1Text = build_esc((string)($hero['ctaPrimary']['text'] ?? 'View CV'));
    $cta1Href = build_esc((string)($hero['ctaPrimary']['href'] ?? 'cv.html'));
    $cta2Text = build_esc((string)($hero['ctaSecondary']['text'] ?? 'Contact'));
    $cta2Href = build_esc((string)($hero['ctaSecondary']['href'] ?? '#contact'));
    $portraitSrc = build_esc((string)($hero['portrait']['src'] ?? 'assets/images/zenith-kandel-portrait.webp'));
    $portraitAlt = build_esc((string)($hero['portrait']['alt'] ?? 'Halftone portrait of Zenith Kandel'));
    [$pw, $ph] = build_image_dims((string)($hero['portrait']['src'] ?? 'assets/images/zenith-kandel-portrait.webp'), 960, 806);
    $born = (string)($hero['born'] ?? 'May 12, 2009');
    $bornIso = ($ts = strtotime($born)) !== false ? date('Y-m-d', $ts) : '2009-05-12';
    $school = build_esc((string)($hero['school'] ?? 'Grade 12, KMSS Bagbazar'));

    $heroBlock = <<<HTML
<section class="hero surface--light" id="top">
        <div class="hero__inner">
          <div class="hero__top">
            <span class="hero__chip">{$chip}</span>
            <div class="hero__top-right">
              <span class="hero__loc">{$loc}</span>
              <span class="hero__clock" aria-label="{$clockAria}">Local time <span class="hero__clock-time" data-clock-time>--:--:--</span></span>
            </div>
          </div>

          <div class="hero__main">
            <div class="hero__bottom">
              <div class="hero__bottom-left">
                <h1 class="hero__display">
                  <span class="hero__line">{$first}</span>
                  <span class="hero__line">{$last}</span>
                </h1>

                <p class="hero__sub">
                  {$sub}
                </p>

                <div class="hero__cta">
                  <a href="{$cta1Href}" class="btn btn--primary">
                    <span>{$cta1Text}</span>
                  </a>
                  <a href="{$cta2Href}" class="btn btn--quiet">
                    <span>{$cta2Text}</span>
                  </a>
                </div>
              </div>

              <div class="hero__portrait">
                <div class="hero__portrait-frame">
                  <img
                    src="{$portraitSrc}"
                    alt="{$portraitAlt}"
                    class="hero__portrait-img"
                    width="{$pw}"
                    height="{$ph}"
                    fetchpriority="high"
                    decoding="sync"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="hero__foot">
            <div class="hero__meta">
              <span class="hero__meta-item">Born <strong><time datetime="{$bornIso}">{$born}</time></strong></span>
              <span class="hero__meta-item">Education <strong>{$school}</strong></span>
            </div>
          </div>
        </div>
      </section>
HTML;
    $html = build_replace_block($html, '<section class="hero surface--light" id="top">', '</section>', $heroBlock);

    // 2. About section
    $aboutTitle = build_esc(is_array($about['title'] ?? null) ? implode(' ', $about['title']) : (string)($about['title'] ?? ''));
    $aboutParasHtml = '';
    foreach (($about['paragraphs'] ?? []) as $p) {
        $aboutParasHtml .= "            <p data-reveal>\n              " . build_esc((string)$p) . "\n            </p>\n";
    }
    $featuresHtml = '';
    foreach (($about['features'] ?? []) as $f) {
        $numRaw = (string)($f['number'] ?? '');
        $numEsc = build_esc($numRaw);
        $counterAttr = '';
        if (preg_match('/^(\d+)\+?$/', trim($numRaw), $m)) {
            $intVal = (int)$m[1];
            if ($intVal > 0 && $intVal < 1900) {
                $counterAttr = ' data-counter="' . $intVal . '"';
            }
        }
        $fTitle = build_esc((string)($f['title'] ?? ''));
        $fDesc = build_esc((string)($f['description'] ?? ''));
        $fFoot = build_esc((string)($f['foot'] ?? ''));
        $featuresHtml .= <<<HTML
            <article class="feature" data-reveal>
              <span class="feature__num"{$counterAttr}>{$numEsc}</span>
              <h3 class="feature__title">{$fTitle}</h3>
              <p class="feature__desc">{$fDesc}</p>
              <span class="feature__foot">{$fFoot}</span>
            </article>

HTML;
    }
    $aboutBlock = <<<HTML
<section class="surface surface--dark" id="about">
        <div class="section">
          <div class="section__head">
            <h2 class="section__title" data-reveal>{$aboutTitle}</h2>
          </div>

          <div class="section__body">
{$aboutParasHtml}          </div>

          <div class="feature-grid">
{$featuresHtml}          </div>
        </div>
      </section>
HTML;
    $html = build_replace_block($html, '<section class="surface surface--dark" id="about">', '</section>', $aboutBlock);

    // 3. Work section header, horizontal cards, and comparison table
    $workTitle = build_esc(is_array($work['title'] ?? null) ? implode(' ', $work['title']) : (string)($work['title'] ?? 'Selected projects'));
    $workIntro = build_esc((string)($work['intro'] ?? ''));
    $workHeadBlock = <<<HTML
<section class="surface surface--light horizontal-scroll-section" id="work">
        <div class="section">
          <div class="section__head">
            <h2 class="section__title" data-reveal>{$workTitle}</h2>
          </div>

          <div class="section__body">
            <p data-reveal>
              {$workIntro}
            </p>
          </div>
        </div>
HTML;
    $workStart = strpos($html, '<section class="surface surface--light horizontal-scroll-section" id="work">');
    $stickyStart = $workStart !== false ? strpos($html, '<div class="horizontal-scroll-sticky">', $workStart) : false;
    if ($workStart !== false && $stickyStart !== false) {
        $html = substr($html, 0, $workStart) . $workHeadBlock . "\n\n        " . substr($html, $stickyStart);
    }

    $workProjects = is_array($work['projects'] ?? null) ? $work['projects'] : [];
    $allProjectsBySlug = [];
    foreach (($data['projects'] ?? []) as $fullProj) {
        $s = build_slug((string)($fullProj['slug'] ?? $fullProj['id'] ?? $fullProj['title'] ?? ''));
        $allProjectsBySlug[$s] = $fullProj;
    }

    $cardsInner = "\n";
    $tableRows = "\n";
    foreach ($workProjects as $idx => $wp) {
        $num = build_esc((string)($wp['num'] ?? sprintf('%02d', $idx + 1)));
        $slug = build_slug((string)($wp['slug'] ?? $wp['title'] ?? 'project'));
        $title = build_esc((string)($wp['title'] ?? ''));
        $tag = build_esc((string)($wp['tag'] ?? ''));
        $desc = build_esc((string)($wp['description'] ?? ''));
        $year = build_esc((string)($wp['year'] ?? '2025'));
        $illus = (string)($wp['illustration'] ?? 'assets/svg/projects/' . $slug . '.svg');
        $illusEsc = build_esc($illus);
        [$iw, $ih, $isRaster] = build_image_dims($illus, 200, 200);
        $imgAlt = $isRaster ? ($title . ' hardware prototype and unit') : '';

        $chips = is_array($wp['chips'] ?? null) ? array_slice($wp['chips'], 0, 4) : [];
        $chipsHtml = '';
        foreach ($chips as $c) {
            $chipsHtml .= '<span>' . build_esc((string)$c) . '</span>';
        }
        $tableStack = build_esc(implode(', ', array_slice(is_array($wp['chips'] ?? null) ? $wp['chips'] : [], 0, 3)));

        $cardsInner .= <<<HTML
              <li class="project" data-reveal>
                <div class="project__top">
                  <span class="project__num">{$num}</span>
                  <span class="project__year">{$year}</span>
                </div>
                <div class="project__art">
                  <img src="{$illusEsc}" alt="{$imgAlt}" width="{$iw}" height="{$ih}" loading="lazy" />
                </div>
                <div class="project__main">
                  <div class="project__head">
                    <span class="project__tag">{$tag}</span>
                    <h3 class="project__title">{$title}</h3>
                  </div>
                  <p class="project__desc">
                    {$desc}
                  </p>
                  <div class="project__chips">
                    {$chipsHtml}
                  </div>
                </div>
                <div class="project__footer">
                  <a href="projects/#{$slug}" class="project__cta-link">
                    <span>View project specs</span>
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12L12 4M6 4h6v6" stroke-linecap="square" /></svg>
                  </a>
                </div>
              </li>

HTML;

        $tableRows .= <<<HTML
                <tr>
                  <td data-label="Project"><a href="projects/#{$slug}">{$title}</a></td>
                  <td data-label="Year" class="work-table__year">{$year}</td>
                  <td data-label="Domain">{$tag}</td>
                  <td data-label="Core stack">{$tableStack}</td>
                </tr>

HTML;
    }

    $viewAllNum = sprintf('%02d', count($workProjects) + 1);
    $cardsInner .= <<<HTML
              <li class="project project--view-all" data-reveal>
                <a href="projects/" class="project__view-all-link" aria-label="Open full projects and security disclosures archive">
                  <div class="project__top">
                    <span class="project__num">{$viewAllNum}</span>
                    <span class="project__year">Archive</span>
                  </div>
                  <div class="project__art project__art--archive">
                    <div class="project__archive-badge">
                      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="7"></rect>
                        <rect x="14" y="3" width="7" height="7"></rect>
                        <rect x="14" y="14" width="7" height="7"></rect>
                        <rect x="3" y="14" width="7" height="7"></rect>
                      </svg>
                    </div>
                  </div>
                  <div class="project__main">
                    <div class="project__head">
                      <span class="project__tag project__tag--accent">Full archive</span>
                      <h3 class="project__title">All projects</h3>
                    </div>
                    <p class="project__desc">
                      Browse hardware prototypes, hackathon builds, and responsible security disclosures with architecture notes.
                    </p>
                    <div class="project__chips">
                      <span>Hardware and IoT</span>
                      <span>Civic tech</span>
                      <span>Web apps</span>
                      <span>Security</span>
                    </div>
                  </div>
                  <div class="project__view-all-action">
                    <span>Open projects archive</span>
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </div>
                </a>
              </li>
            
HTML;

    $html = build_replace_tag_inner($html, '<ol class="project-list">', '</ol>', $cardsInner);
    $html = build_replace_tag_inner($html, "              <tbody>", "              </tbody>", $tableRows . "              ");

    // 4. Stack section
    $stackTitle = build_esc(is_array($stack['title'] ?? null) ? implode(' ', $stack['title']) : (string)($stack['title'] ?? 'Tools I work with'));
    $stackIntro = build_esc((string)($stack['intro'] ?? ''));
    $stackRowsHtml = '';
    foreach (($stack['rows'] ?? []) as $row) {
        $label = build_esc((string)($row['label'] ?? ''));
        $toolsHtml = '';
        foreach (($row['tools'] ?? []) as $tool) {
            $toolsHtml .= "                <li>" . build_esc((string)$tool) . "</li>\n";
        }
        $stackRowsHtml .= <<<HTML
            <div class="stack-row" data-reveal>
              <h3 class="stack-row__label">{$label}</h3>
              <ul class="stack-row__tools">
{$toolsHtml}              </ul>
            </div>

HTML;
    }
    $stackBlock = <<<HTML
<section class="surface surface--dark" id="stack">
        <div class="section">
          <div class="section__head">
            <h2 class="section__title" data-reveal>{$stackTitle}</h2>
          </div>

          <div class="section__body">
            <p data-reveal>
              {$stackIntro}
            </p>
          </div>

          <div class="stack-list">
{$stackRowsHtml}          </div>
        </div>
      </section>
HTML;
    $html = build_replace_block($html, '<section class="surface surface--dark" id="stack">', '</section>', $stackBlock);

    // 5. Research section
    $resTitle = build_esc(is_array($research['title'] ?? null) ? implode(' ', $research['title']) : (string)($research['title'] ?? 'Security disclosures'));
    $resIntro = build_esc((string)($research['intro'] ?? ''));
    $disclosuresHtml = '';
    foreach (($research['disclosures'] ?? []) as $d) {
        $target = build_esc((string)($d['target'] ?? ''));
        $status = build_esc((string)($d['status'] ?? ''));
        $dTitle = build_esc((string)($d['title'] ?? ''));
        $dDesc = build_esc((string)($d['description'] ?? ''));
        $tagsHtml = '';
        foreach (($d['tags'] ?? []) as $tag) {
            $tagsHtml .= "                <span>" . build_esc((string)$tag) . "</span>\n";
        }
        $disclosuresHtml .= <<<HTML
            <article class="disclosure" data-reveal>
              <div class="disclosure__top">
                <span class="disclosure__target">{$target}</span>
                <span class="disclosure__status">{$status}</span>
              </div>
              <h3 class="disclosure__title">{$dTitle}</h3>
              <p class="disclosure__desc">
                {$dDesc}
              </p>
              <div class="disclosure__foot">
{$tagsHtml}              </div>
            </article>

HTML;
    }
    $researchBlock = <<<HTML
<section class="surface surface--light" id="research">
        <div class="section">
          <div class="section__head">
            <h2 class="section__title" data-reveal>{$resTitle}</h2>
          </div>

          <div class="section__body">
            <p data-reveal>
              {$resIntro}
            </p>
          </div>

          <div class="disclosures">
{$disclosuresHtml}          </div>
        </div>
      </section>
HTML;
    $html = build_replace_block($html, '<section class="surface surface--light" id="research">', '</section>', $researchBlock);

    // 6. Contact section
    $contactTitle = build_esc(is_array($contact['title'] ?? null) ? implode(' ', $contact['title']) : (string)($contact['title'] ?? 'Work together'));
    $contactIntro = build_esc((string)($contact['intro'] ?? ''));
    $fieldsHtml = '';
    foreach (($contact['fields'] ?? []) as $field) {
        $fLabel = build_esc((string)($field['label'] ?? ''));
        $fVal = build_esc((string)($field['value'] ?? ''));
        if (($field['type'] ?? '') === 'link' && !empty($field['href'])) {
            $fHref = build_esc((string)$field['href']);
            $fieldsHtml .= <<<HTML
              <div class="contact-row" data-reveal>
                <dt class="contact-row__label">{$fLabel}</dt>
                <dd>
                  <a href="{$fHref}" class="contact-row__value">{$fVal}</a>
                </dd>
              </div>

HTML;
        } else {
            $fieldsHtml .= <<<HTML
              <div class="contact-row" data-reveal>
                <dt class="contact-row__label">{$fLabel}</dt>
                <dd class="contact-row__value">{$fVal}</dd>
              </div>

HTML;
        }
    }
    $socialsHtml = '';
    foreach (($contact['socials'] ?? []) as $social) {
        $sLabel = build_esc((string)($social['label'] ?? ''));
        $sHandle = build_esc((string)($social['handle'] ?? ''));
        $sUrl = build_esc((string)($social['url'] ?? ''));
        $rel = strtolower((string)($social['label'] ?? '')) === 'website' ? 'noopener noreferrer' : 'me noopener noreferrer';
        $socialsHtml .= <<<HTML
              <li data-reveal>
                <a href="{$sUrl}" target="_blank" rel="{$rel}" class="social">
                  <span class="social__label">{$sLabel}</span>
                  <span class="social__handle">{$sHandle}</span>
                  <svg class="social__arrow" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                    <path d="M4 12 L12 4 M6 4 H12 V10" stroke-linecap="square" />
                  </svg>
                </a>
              </li>

HTML;
    }
    $ctaBtnText = build_esc((string)($contact['ctaButton']['text'] ?? 'Email me'));
    $ctaBtnHref = build_esc((string)($contact['ctaButton']['href'] ?? 'mailto:zenithkandel0@gmail.com'));
    $contactBlock = <<<HTML
<section class="surface surface--dark surface--cta" id="contact">
        <div class="section">
          <div class="section__head">
            <h2 class="section__title" data-reveal>{$contactTitle}</h2>
          </div>

          <div class="section__body">
            <p data-reveal>
              {$contactIntro}
            </p>
          </div>

          <div class="contact-grid">
            <dl class="contact-list">
{$fieldsHtml}            </dl>

            <ul class="social-list">
{$socialsHtml}            </ul>
          </div>

          <div class="cta-strip" data-reveal>
            <a href="{$ctaBtnHref}" class="btn btn--primary">
              <span>{$ctaBtnText}</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                <path d="M5 12 H19 M13 6 L19 12 L13 18" />
              </svg>
            </a>
          </div>
        </div>
      </section>
HTML;
    $html = build_replace_block($html, '<section class="surface surface--dark surface--cta" id="contact">', '</section>', $contactBlock);

    // 7. JSON-LD update in index.html
    $html = preg_replace_callback('/<script type="application\/ld\+json">\s*(.*?)\s*<\/script>/s', function ($matches) use ($workProjects, $allProjectsBySlug, $isoNow) {
        $graphData = json_decode($matches[1], true);
        if (!is_array($graphData) || empty($graphData['@graph'])) {
            return $matches[0];
        }
        $schemaElements = [];
        foreach ($workProjects as $i => $wp) {
            $slug = build_slug((string)($wp['slug'] ?? $wp['title'] ?? ''));
            $merged = $allProjectsBySlug[$slug] ?? $wp;
            if (!isset($merged['coverImage']) && isset($wp['illustration'])) {
                $merged['coverImage'] = $wp['illustration'];
            }
            $schemaElements[] = build_schema_item($merged, $i + 1);
        }
        foreach ($graphData['@graph'] as &$node) {
            if (($node['@type'] ?? '') === 'ProfilePage') {
                $node['dateModified'] = $isoNow;
            }
            if (($node['@type'] ?? '') === 'ItemList') {
                $node['numberOfItems'] = count($schemaElements);
                $node['itemListElement'] = $schemaElements;
            }
        }
        unset($node);
        $encoded = json_encode($graphData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $indented = preg_replace('/^/m', '    ', $encoded);
        return "<script type=\"application/ld+json\">\n" . $indented . "\n    </script>";
    }, $html, 1);

    return file_put_contents($path, $html, LOCK_EX) !== false;
}

function build_projects_html(array $data, string $isoNow): bool {
    $path = PROJECT_ROOT . '/projects/index.html';
    if (!is_file($path)) {
        return false;
    }
    $html = file_get_contents($path);
    if ($html === false) {
        return false;
    }

    $projects = is_array($data['projects'] ?? null) ? $data['projects'] : [];
    $count = count($projects);
    $countLabel = $count . ($count === 1 ? ' entry' : ' entries');

    $html = build_replace_tag_inner($html, '<span class="archive-header__count" id="archiveCount">', '</span>', $countLabel);

    // Categories bar
    $categories = [];
    foreach ($projects as $p) {
        $cat = trim((string)($p['category'] ?? ''));
        if ($cat !== '' && !in_array($cat, $categories, true)) {
            $categories[] = $cat;
        }
    }
    $catButtons = "\n"
        . '            <button type="button" class="archive-cat-btn is-active" data-cat="all" aria-pressed="true">All</button>' . "\n"
        . '            <button type="button" class="archive-cat-btn" data-cat="featured" aria-pressed="false">Featured</button>' . "\n";
    foreach ($categories as $cat) {
        $cEsc = build_esc($cat);
        $catButtons .= "            <button type=\"button\" class=\"archive-cat-btn\" data-cat=\"{$cEsc}\" aria-pressed=\"false\">{$cEsc}</button>\n";
    }
    $html = build_replace_tag_inner(
        $html,
        '<div class="archive-categories" id="archiveCategories" role="group" aria-label="Filter by category">',
        '</div>',
        $catButtons . '          '
    );

    // Cards grid + embedded #projectsData payload
    $cardsHtml = "\n";
    $embeddedList = [];
    foreach ($projects as $i => $p) {
        $id = build_slug((string)($p['id'] ?? $p['slug'] ?? $p['title'] ?? ''));
        $slug = build_slug((string)($p['slug'] ?? $id));
        $num = build_esc((string)($p['num'] ?? sprintf('%02d', $i + 1)));
        $year = build_esc((string)($p['year'] ?? '2025'));
        $title = build_esc((string)($p['title'] ?? ''));
        $tag = build_esc((string)($p['tag'] ?? $p['category'] ?? ''));
        $desc = build_esc((string)($p['description'] ?? ''));
        $longDesc = build_esc((string)($p['longDescription'] ?? ''));
        $cover = (string)($p['coverImage'] ?? $p['image'] ?? $p['illustration'] ?? '');
        $images = is_array($p['images'] ?? null) ? array_values(array_filter($p['images'])) : ($cover !== '' ? [$cover] : []);
        if ($cover === '' && count($images) > 0) {
            $cover = (string)$images[0];
        }
        $coverAttr = build_esc($cover !== '' ? '../' . ltrim($cover, '/') : '');
        [$iw, $ih, $isRaster] = build_image_dims($cover, 200, 200);
        $imgAlt = $isRaster ? ($title . ' hardware prototype and unit') : ($title . ' project diagram');

        $photoBadge = '';
        if (count($images) > 1) {
            $imgCount = count($images);
            $photoBadge = <<<HTML

              <span class="archive-item__photo-count">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/></svg>
                <span>{$imgCount}</span>
              </span>
HTML;
        }

        $chips = is_array($p['chips'] ?? null) ? $p['chips'] : [];
        $chipsHtml = '';
        foreach ($chips as $chip) {
            $chipsHtml .= '<span>' . build_esc((string)$chip) . '</span>';
        }

        $footerHtml = '';
        if (!empty($p['githubUrl'])) {
            $gUrl = build_esc((string)$p['githubUrl']);
            $footerHtml .= "\n              <a href=\"{$gUrl}\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"archive-cta-btn archive-cta-btn--secondary\"><span>GitHub</span></a>";
        }
        if (!empty($p['liveUrl'])) {
            $lUrl = build_esc((string)$p['liveUrl']);
            $footerHtml .= "\n              <a href=\"{$lUrl}\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"archive-cta-btn archive-cta-btn--primary\"><span>Live demo</span></a>";
        }
        $footerHtml .= "\n              <button type=\"button\" class=\"archive-cta-btn archive-cta-btn--ghost\" data-open-project=\"{$slug}\"><span>Full details</span></button>\n            ";

        $specsHtml = '';
        if ($longDesc !== '') {
            $specsHtml = <<<HTML

            <details class="archive-item__specs">
              <summary>Architecture and context</summary>
              <p class="archive-item__long">{$longDesc}</p>
            </details>
HTML;
        }

        $cardsHtml .= <<<HTML
          <article class="archive-item" id="{$slug}" data-id="{$slug}">
            <div class="archive-item__top">
              <span class="archive-item__num">{$num}</span>
              <span class="archive-item__year">{$year}</span>
            </div>
            <button type="button" class="archive-item__banner" data-open-project="{$slug}" aria-label="Open gallery and details for {$title}">
              <img src="{$coverAttr}" alt="{$imgAlt}" width="{$iw}" height="{$ih}" loading="lazy" />{$photoBadge}
            </button>
            <span class="archive-item__tag">{$tag}</span>
            <h2 class="archive-item__title">{$title}</h2>
            <p class="archive-item__desc">{$desc}</p>{$specsHtml}
            <div class="archive-item__chips">
              {$chipsHtml}
            </div>
            <div class="archive-item__footer">{$footerHtml}</div>
          </article>

HTML;

        $embeddedList[] = [
            'id' => $id,
            'slug' => $slug,
            'num' => (string)($p['num'] ?? sprintf('%02d', $i + 1)),
            'title' => (string)($p['title'] ?? ''),
            'tag' => (string)($p['tag'] ?? ''),
            'category' => (string)($p['category'] ?? ''),
            'year' => (string)($p['year'] ?? ''),
            'featured' => !empty($p['featured']),
            'badge' => (string)($p['badge'] ?? ''),
            'description' => (string)($p['description'] ?? ''),
            'longDescription' => (string)($p['longDescription'] ?? ''),
            'chips' => array_values($chips),
            'coverImage' => $cover,
            'images' => $images,
            'githubUrl' => (string)($p['githubUrl'] ?? ''),
            'liveUrl' => (string)($p['liveUrl'] ?? ''),
        ];
    }

    $html = build_replace_tag_inner(
        $html,
        '<section class="archive-grid" id="projectsGrid" aria-label="Project list">',
        '</section>',
        $cardsHtml . '        '
    );

    $projectsJson = json_encode(['projects' => $embeddedList], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $projectsIndented = preg_replace('/^/m', '    ', $projectsJson);
    $html = build_replace_tag_inner(
        $html,
        '<script id="projectsData" type="application/json">',
        '</script>',
        "\n" . $projectsIndented . "\n    "
    );

    // JSON-LD update
    $html = preg_replace_callback('/<script type="application\/ld\+json">\s*(.*?)\s*<\/script>/s', function ($matches) use ($projects, $isoNow) {
        $graphData = json_decode($matches[1], true);
        if (!is_array($graphData) || empty($graphData['@graph'])) {
            return $matches[0];
        }
        $schemaElements = [];
        foreach ($projects as $i => $p) {
            $schemaElements[] = build_schema_item($p, $i + 1);
        }
        foreach ($graphData['@graph'] as &$node) {
            if (($node['@type'] ?? '') === 'CollectionPage') {
                $node['dateModified'] = $isoNow;
            }
            if (($node['@type'] ?? '') === 'ItemList') {
                $node['numberOfItems'] = count($schemaElements);
                $node['itemListElement'] = $schemaElements;
            }
        }
        unset($node);
        $encoded = json_encode($graphData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $indented = preg_replace('/^/m', '    ', $encoded);
        return "<script type=\"application/ld+json\">\n" . $indented . "\n    </script>";
    }, $html, 1);

    return file_put_contents($path, $html, LOCK_EX) !== false;
}

function build_markdown_and_llms(array $data): array {
    $results = [];
    $hero = $data['hero'] ?? [];
    $about = $data['about'] ?? [];
    $work = $data['work'] ?? [];
    $stack = $data['stack'] ?? [];
    $research = $data['research'] ?? [];
    $contact = $data['contact'] ?? [];
    $projects = $data['projects'] ?? [];

    $email = '';
    $phone = '';
    foreach (($contact['fields'] ?? []) as $f) {
        $lbl = strtolower((string)($f['label'] ?? ''));
        if (str_contains($lbl, 'email')) {
            $email = (string)($f['value'] ?? '');
        } elseif (str_contains($lbl, 'phone')) {
            $phone = (string)($f['value'] ?? '');
        }
    }
    $githubUrl = 'https://github.com/zenithkandel';
    $linkedinUrl = 'https://www.linkedin.com/in/zenithkandel';
    $igUrl = 'https://instagram.com/kandel.zenith';
    foreach (($contact['socials'] ?? []) as $s) {
        $lbl = strtolower((string)($s['label'] ?? ''));
        if ($lbl === 'github') $githubUrl = (string)$s['url'];
        if ($lbl === 'linkedin') $linkedinUrl = (string)$s['url'];
        if ($lbl === 'instagram') $igUrl = (string)$s['url'];
    }

    $born = (string)($hero['born'] ?? 'May 12, 2009');
    $school = (string)($hero['school'] ?? 'Grade 12, KMSS Bagbazar');
    $loc = (string)($hero['location'] ?? 'Kathmandu, Nepal');

    // index.md
    $md = [];
    $md[] = '# ' . ($data['brand']['name'] ?? 'Zenith Kandel');
    $md[] = '';
    $md[] = '> ' . ($hero['subtitle'] ?? 'Full-stack developer, security researcher, and hardware builder in Kathmandu, Nepal.');
    $md[] = '';
    $md[] = '- **Website:** https://zenithkandel.com.np/';
    if ($email !== '') $md[] = "- **Email:** {$email}";
    if ($phone !== '') $md[] = "- **Phone / WhatsApp:** {$phone}";
    $md[] = "- **Location:** {$loc}";
    $md[] = "- **Education:** {$school}";
    $md[] = "- **Born:** {$born}";
    $md[] = "- **GitHub:** {$githubUrl}";
    $md[] = "- **LinkedIn:** {$linkedinUrl}";
    $md[] = "- **Instagram:** {$igUrl}";
    $md[] = '';
    $md[] = '## About';
    $md[] = '';
    foreach (($about['paragraphs'] ?? []) as $p) {
        $md[] = (string)$p;
        $md[] = '';
    }
    $md[] = '### Summary Metrics';
    $md[] = '';
    foreach (($about['features'] ?? []) as $f) {
        $md[] = '- **' . ($f['number'] ?? '') . ' ' . ($f['title'] ?? '') . ':** ' . ($f['description'] ?? '') . ' (' . ($f['foot'] ?? '') . ')';
    }
    $md[] = '';
    $md[] = '## Technical Stack';
    $md[] = '';
    foreach (($stack['rows'] ?? []) as $row) {
        $md[] = '- **' . ($row['label'] ?? '') . ':** ' . implode(', ', $row['tools'] ?? []);
    }
    $md[] = '';
    $md[] = '## Selected Projects';
    $md[] = '';
    foreach (($work['projects'] ?? []) as $i => $wp) {
        $chips = implode(', ', $wp['chips'] ?? []);
        $md[] = ($i + 1) . '. **' . ($wp['title'] ?? '') . '** (' . ($wp['year'] ?? '') . ', ' . ($wp['tag'] ?? '') . ') — ' . ($wp['description'] ?? '') . ($chips !== '' ? " [{$chips}]" : '');
    }
    $md[] = '';
    $md[] = '## Security Disclosures';
    $md[] = '';
    foreach (($research['disclosures'] ?? []) as $d) {
        $md[] = '- **' . ($d['target'] ?? '') . ' (' . ($d['status'] ?? '') . '):** ' . ($d['title'] ?? '') . ' — ' . ($d['description'] ?? '');
    }
    $md[] = '';
    $md[] = '## Contact';
    $md[] = '';
    if ($email !== '') $md[] = "- **Email:** [{$email}](mailto:{$email})";
    if ($phone !== '') $md[] = "- **Phone / WhatsApp:** {$phone}";
    $md[] = '- **Projects Archive:** https://zenithkandel.com.np/projects/';
    $md[] = '- **Curriculum Vitae:** https://zenithkandel.com.np/cv.html';
    $md[] = '- **Security Policy (RFC 9116):** https://zenithkandel.com.np/.well-known/security.txt';
    $results['index.md'] = file_put_contents(PROJECT_ROOT . '/index.md', implode("\n", $md) . "\n", LOCK_EX) !== false;

    // projects/index.md
    $pmd = [];
    $pmd[] = '# Projects and Security Archive, Zenith Kandel';
    $pmd[] = '';
    $pmd[] = '> Complete catalog of civic web applications, off-grid RF hardware prototypes, transit tools, IoT builds, and responsible security disclosures by Zenith Kandel.';
    $pmd[] = '';
    $pmd[] = 'Canonical HTML view: https://zenithkandel.com.np/projects/  ';
    $pmd[] = 'Machine-readable dataset: https://zenithkandel.com.np/data/data.json';
    foreach ($projects as $i => $p) {
        $num = $p['num'] ?? sprintf('%02d', $i + 1);
        $pmd[] = '';
        $pmd[] = "## {$num}. " . ($p['title'] ?? '') . ' (' . ($p['year'] ?? '') . ')';
        $pmd[] = '- **Category:** ' . ($p['category'] ?? '') . ' (`' . ($p['tag'] ?? '') . '`)';
        if (!empty($p['badge'])) {
            $pmd[] = '- **Badge:** ' . $p['badge'];
        }
        $pmd[] = '- **Summary:** ' . ($p['description'] ?? '');
        if (!empty($p['longDescription'])) {
            $pmd[] = '- **Architecture and Context:** ' . $p['longDescription'];
        }
        $pmd[] = '- **Technologies:** ' . implode(', ', $p['chips'] ?? []);
        if (!empty($p['githubUrl'])) {
            $pmd[] = '- **GitHub:** ' . $p['githubUrl'];
        }
        if (!empty($p['liveUrl'])) {
            $pmd[] = '- **Live Demo:** ' . $p['liveUrl'];
        }
    }
    $results['projects/index.md'] = file_put_contents(PROJECT_ROOT . '/projects/index.md', implode("\n", $pmd) . "\n", LOCK_EX) !== false;

    // llms-full.txt
    $llms = [];
    $llms[] = '# Zenith Kandel — Full Context';
    $llms[] = '';
    $llms[] = '> Complete single-file reference for AI agents covering Zenith Kandel\'s biography, technical stack, projects and security disclosures, curriculum vitae, and machine-readable endpoints.';
    $llms[] = '';
    $llms[] = '---';
    $llms[] = '';
    $llms[] = '## Identity & Contact';
    $llms[] = '';
    $llms[] = '- **Name:** ' . ($data['brand']['name'] ?? 'Zenith Kandel');
    $llms[] = '- **Role:** ' . ($data['brand']['tagline'] ?? 'Developer, Security Researcher, Builder');
    $llms[] = "- **Born:** {$born}";
    $llms[] = "- **Location:** {$loc}";
    $llms[] = "- **Education:** {$school}";
    $llms[] = '- **Canonical Website:** https://zenithkandel.com.np/';
    $llms[] = '- **Projects Archive:** https://zenithkandel.com.np/projects/';
    $llms[] = '- **Curriculum Vitae:** https://zenithkandel.com.np/cv.html';
    if ($email !== '') $llms[] = "- **Email:** {$email}";
    if ($phone !== '') $llms[] = "- **Phone / WhatsApp:** {$phone}";
    $llms[] = "- **GitHub:** {$githubUrl}";
    $llms[] = "- **LinkedIn:** {$linkedinUrl}";
    $llms[] = "- **Instagram:** {$igUrl}";
    $llms[] = '- **Security Contact (RFC 9116):** https://zenithkandel.com.np/.well-known/security.txt';
    $llms[] = '';
    $llms[] = '---';
    $llms[] = '';
    $llms[] = '## Biography & Background';
    $llms[] = '';
    foreach (($about['paragraphs'] ?? []) as $p) {
        $llms[] = (string)$p;
        $llms[] = '';
    }
    $llms[] = '---';
    $llms[] = '';
    $llms[] = '## Technical Skills';
    $llms[] = '';
    foreach (($stack['rows'] ?? []) as $row) {
        $llms[] = '- **' . ($row['label'] ?? '') . ':** ' . implode(', ', $row['tools'] ?? []);
    }
    $llms[] = '';
    $llms[] = '---';
    $llms[] = '';
    $llms[] = '## Projects & Security Research (' . count($projects) . ' Entries)';
    foreach ($projects as $i => $p) {
        $num = $p['num'] ?? sprintf('%02d', $i + 1);
        $slug = build_slug((string)($p['slug'] ?? $p['id'] ?? $p['title'] ?? ''));
        $llms[] = '';
        $llms[] = "### {$num}. " . ($p['title'] ?? '') . ' (' . ($p['year'] ?? '') . ' · ' . ($p['category'] ?? '') . ')';
        $llms[] = (string)($p['longDescription'] ?: $p['description'] ?? '');
        $llms[] = '- **Stack:** ' . implode(', ', $p['chips'] ?? []);
        $llms[] = '- **URL:** https://zenithkandel.com.np/projects/#' . $slug;
    }
    $llms[] = '';
    $llms[] = '---';
    $llms[] = '';
    $llms[] = '## Machine-Readable Endpoints';
    $llms[] = '';
    $llms[] = '- `https://zenithkandel.com.np/llms.txt` — Structured index for LLMs (`llmstxt.org`)';
    $llms[] = '- `https://zenithkandel.com.np/index.md` — Markdown twin of `/`';
    $llms[] = '- `https://zenithkandel.com.np/projects/index.md` — Markdown twin of `/projects/`';
    $llms[] = '- `https://zenithkandel.com.np/cv.md` — Markdown twin of `/cv`';
    $llms[] = '- `https://zenithkandel.com.np/resume.json` — JSON Resume (`jsonresume.org`)';
    $llms[] = '- `https://zenithkandel.com.np/data/data.json` — Canonical portfolio dataset';
    $llms[] = '- `https://zenithkandel.com.np/openapi.json` — OpenAPI 3.1 schema for public JSON endpoints';
    $llms[] = '- `https://zenithkandel.com.np/.well-known/api-catalog` — RFC 9727 linkset catalog';
    $llms[] = '- `https://zenithkandel.com.np/.well-known/security.txt` — RFC 9116 security contact';
    $llms[] = '- `https://zenithkandel.com.np/feed.xml` — Atom 1.0 syndication feed';
    $llms[] = '- `https://zenithkandel.com.np/sitemap.xml` — XML sitemap with image metadata';
    $llms[] = '- `https://zenithkandel.com.np/robots.txt` — Crawler governance policy';
    $results['llms-full.txt'] = file_put_contents(PROJECT_ROOT . '/llms-full.txt', implode("\n", $llms) . "\n", LOCK_EX) !== false;

    return $results;
}

function build_sitemap_xml(array $data, string $dateYmd): bool {
    $base = 'https://zenithkandel.com.np';
    $heroSrc = ltrim((string)($data['hero']['portrait']['src'] ?? 'assets/images/zenith-kandel-portrait.webp'), '/');
    $projectImages = '';
    foreach (($data['projects'] ?? []) as $p) {
        if (!empty($p['category']) && str_contains(strtolower((string)$p['category']), 'security')) {
            continue;
        }
        $cover = ltrim((string)($p['coverImage'] ?? $p['image'] ?? $p['illustration'] ?? ''), '/');
        if ($cover === '') {
            continue;
        }
        $pTitle = build_xml_esc((string)($p['title'] ?? ''));
        $pTag = build_xml_esc((string)($p['tag'] ?? ''));
        $imgLoc = build_xml_esc($base . '/' . $cover);
        $projectImages .= <<<XML
    <image:image>
      <image:loc>{$imgLoc}</image:loc>
      <image:title>{$pTitle}, {$pTag}</image:title>
    </image:image>

XML;
    }

    $heroImgLoc = build_xml_esc($base . '/' . $heroSrc);
    $xml = <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>{$base}/</loc>
    <lastmod>{$dateYmd}</lastmod>
    <image:image>
      <image:loc>{$heroImgLoc}</image:loc>
      <image:title>Zenith Kandel, Developer and Security Researcher</image:title>
      <image:caption>Halftone portrait of Zenith Kandel in Kathmandu, Nepal</image:caption>
    </image:image>
  </url>
  <url>
    <loc>{$base}/projects/</loc>
    <lastmod>{$dateYmd}</lastmod>
{$projectImages}  </url>
  <url>
    <loc>{$base}/cv.html</loc>
    <lastmod>{$dateYmd}</lastmod>
  </url>
</urlset>

XML;

    return file_put_contents(PROJECT_ROOT . '/sitemap.xml', $xml, LOCK_EX) !== false;
}

function build_static_site(array $data): array {
    $tz = new DateTimeZone('Asia/Kathmandu');
    $now = new DateTimeImmutable('now', $tz);
    $isoNow = $now->format('Y-m-d\T00:00:00P');
    $dateYmd = $now->format('Y-m-d');

    $results = [
        'index.html' => build_index_html($data, $isoNow),
        'projects/index.html' => build_projects_html($data, $isoNow),
        'sitemap.xml' => build_sitemap_xml($data, $dateYmd),
    ];
    return array_merge($results, build_markdown_and_llms($data));
}

function ping_indexnow(array $urls, string $key = 'c8a4f2e91d7b40529e3a6f1b8c04d572'): array {
    $payload = json_encode([
        'host' => 'zenithkandel.com.np',
        'key' => $key,
        'keyLocation' => "https://zenithkandel.com.np/{$key}.txt",
        'urlList' => array_values($urls),
    ], JSON_UNESCAPED_SLASHES);

    $endpoint = 'https://api.indexnow.org/indexnow';
    if (function_exists('curl_init')) {
        $ch = @curl_init($endpoint);
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $payload,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 3,
                CURLOPT_CONNECTTIMEOUT => 2,
            ]);
            @curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err = curl_error($ch);
            curl_close($ch);
            return ['status' => $code, 'ok' => $code >= 200 && $code < 300, 'error' => $err ?: null];
        }
    }

    $ctx = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json; charset=utf-8\r\n",
            'content' => $payload,
            'timeout' => 3,
            'ignore_errors' => true,
        ],
    ]);
    $res = @file_get_contents($endpoint, false, $ctx);
    return ['status' => $res !== false ? 200 : 0, 'ok' => $res !== false];
}

if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    $dataFile = PROJECT_ROOT . '/data/data.json';
    $raw = is_file($dataFile) ? file_get_contents($dataFile) : false;
    $decoded = $raw !== false ? json_decode($raw, true) : null;
    if (!is_array($decoded)) {
        fwrite(STDERR, "Failed to load data/data.json\n");
        exit(1);
    }
    $built = build_static_site($decoded);
    echo json_encode(['built' => $built], JSON_PRETTY_PRINT) . "\n";
}
