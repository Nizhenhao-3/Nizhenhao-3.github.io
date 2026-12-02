---
layout: about
title: Zhenhao Ni
image: /assets/img/short_time_img.jpg
description: >
  Zhenhao Ni studies humanoid loco-manipulation and sim-to-real learning. Research Intern at XVI Robotics and incoming Research Assistant at NUS.
hide_description: true
---

<div class="academic-home">
  <section class="home-intro" aria-label="About Zhenhao Ni">
    <p class="affiliation-line">Incoming Research Assistant at <a href="https://www.nus.edu.sg/" aria-label="National University of Singapore">NUS</a></p>
    <p class="intro-lead">I study how humanoid robots learn to walk, reach, and grasp from demonstrations.</p>
    <p class="intro-body">I’m a research intern at <a href="https://xvirobotics.com/">XVI Robotics</a>. I’m exploring how to adapt a handful of teleoperated demonstrations to new objects and scenes in simulation, and how well policies trained on those images transfer to a real robot.</p>
    <nav class="contact-links" aria-label="Contact and profiles">
      <a class="cv-link" title="Curriculum vitae, September 2026 (PDF)" href="{{ '/assets/Zhenhao_CV.pdf' | relative_url }}">Curriculum vitae <span class="cv-format">PDF</span></a>
      <a href="mailto:zhenhaoni4@gmail.com">Email <span aria-hidden="true">&nbsp;↗</span></a>
      <a href="https://github.com/Nizhenhao-3" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">&nbsp;↗</span></a>
      <a href="https://x.com/ZhenHaoNi1" target="_blank" rel="noopener noreferrer">Twitter <span aria-hidden="true">&nbsp;↗</span></a>
    </nav>
    <p class="opportunity-note">I’m interested in PhD opportunities in robot learning for Fall 2027.</p>
  </section>

  <section aria-labelledby="publications">
    <h2 id="publications">Selected publications</h2>
    <ul class="publication-list">
      <li>
        <article class="publication-card" aria-labelledby="simple-title">
          <a class="publication-media-link" href="https://psi-lab.ai/SIMPLE" target="_blank" rel="noopener noreferrer" aria-label="SIMPLE project page">
            <img class="publication-media" src="{{ '/assets/img/teaser.webp' | relative_url }}" width="1800" height="1013" alt="SIMPLE: humanoid robots performing manipulation tasks in simulated homes" decoding="async" />
          </a>
          <div class="publication-content">
            <p class="publication-venue"><span class="venue-label">CoRL 2026</span><span class="venue-name">Conference on Robot Learning</span></p>
            <h3 class="publication-title" id="simple-title"><a href="https://psi-lab.ai/SIMPLE" target="_blank" rel="noopener noreferrer">SIMPLE: Simulation-Based Policy Learning and Evaluation for Humanoid Loco-Manipulation</a></h3>
            <p class="publication-authors">Songlin Wei<sup>*</sup>, <b>Zhenhao Ni</b><sup>*</sup>, Jie Liu<sup>*</sup>, Zhenyu Zhao<sup>*</sup>, Junjie Ye, Hongyi Jing, Junkai Xia, Xiawei Liu, Michael Leong, Liang Heng, Di Huang, Yue Wang<sup>†</sup></p>
            <p class="paper-contribution">As a co-first author, I built tools to generate whole-body demonstrations and replay them in MuJoCo and Isaac Sim. I also designed tests that vary object poses, lighting, and distractors.</p>
            <nav class="publication-links" aria-label="SIMPLE resources">
              <a href="https://arxiv.org/abs/2606.08278" target="_blank" rel="noopener noreferrer">Paper <span aria-hidden="true">↗</span></a>
              <a href="https://psi-lab.ai/SIMPLE" target="_blank" rel="noopener noreferrer">Project <span aria-hidden="true">↗</span></a>
              <a href="https://github.com/physical-superintelligence-lab/SIMPLE" target="_blank" rel="noopener noreferrer">Code <span aria-hidden="true">↗</span></a>
            </nav>
          </div>
        </article>
      </li>
      <li>
        <article class="publication-card" aria-labelledby="psi-title">
          <a class="publication-media-link" href="https://psi-lab.ai/Psi0" target="_blank" rel="noopener noreferrer" aria-label="Ψ₀ project page">
            <img class="publication-media" src="{{ '/assets/img/psi0.gif' | relative_url }}" width="569" height="320" alt="Ψ₀ humanoid loco-manipulation research demonstration" loading="lazy" decoding="async" />
          </a>
          <div class="publication-content">
            <p class="publication-venue"><span class="venue-label">RSS 2026</span><span class="venue-name">Robotics: Science and Systems</span></p>
            <h3 class="publication-title" id="psi-title"><a href="https://psi-lab.ai/Psi0" target="_blank" rel="noopener noreferrer">Ψ₀: An Open Foundation Model Towards Universal Humanoid Loco-Manipulation</a></h3>
            <p class="publication-authors">Songlin Wei<sup>*</sup>, Hongyi Jing<sup>*</sup>, Boqian Li<sup>*</sup>, Zhenyu Zhao<sup>*</sup>, Jiageng Mao, <b>Zhenhao Ni</b>, Sicheng He, Sheng Zang, Xiawei Liu, Kaidi Kang, Jie Liu, Weiduo Yuan, Marco Pavone, Di Huang, Yue Wang<sup>†</sup></p>
            <p class="paper-contribution">I built the simulation benchmark and evaluated Ψ₀ alongside ACT, Diffusion Policy, GR00T, and InternVLA on humanoid manipulation tasks.</p>
            <p class="publication-award"><span class="award-highlight">Best Paper Award</span><span class="award-context">CVPR 2026 · 3D-LLM/VLA Workshop</span></p>
            <nav class="publication-links" aria-label="Ψ₀ resources">
              <a href="https://roboticsproceedings.org/rss22/p021.html" target="_blank" rel="noopener noreferrer">Proceedings <span aria-hidden="true">&nbsp;↗</span></a>
              <a href="https://arxiv.org/abs/2603.12263" target="_blank" rel="noopener noreferrer">arXiv <span aria-hidden="true">↗</span></a>
              <a href="https://psi-lab.ai/Psi0" target="_blank" rel="noopener noreferrer">Project <span aria-hidden="true">↗</span></a>
              <a href="https://github.com/physical-superintelligence-lab/Psi0" target="_blank" rel="noopener noreferrer">Code <span aria-hidden="true">↗</span></a>
            </nav>
          </div>
        </article>
      </li>
    </ul>
    <p class="publication-note">* Equal contribution. † Corresponding author.</p>
  </section>

  <section class="experience" aria-labelledby="experience">
    <h2 id="experience">Research experience</h2>
    <ul>
      <li>
        <span class="experience-date">Jul 2026 – present</span>
        <div><h3>XVI Robotics</h3><p>I work on whole-body motion tracking over uneven terrain and generate paired egocentric video and action data for humanoid learning.</p></div>
      </li>
      <li>
        <span class="experience-date">Jul 2025 – Jun 2026</span>
        <div><h3>Physical Superintelligence Lab, USC</h3><p>Working with Prof. Yue Wang, I developed demonstration and evaluation tools for <a href="#simple-title">SIMPLE</a> and <a href="#psi-title">Ψ₀</a>.</p></div>
      </li>
      <li>
        <span class="experience-date">Oct 2024 – Jun 2025</span>
        <div><h3>HRI Lab, Chinese Academy of Sciences</h3><p>With Prof. Yuyi Liu, I studied how a wheeled robot can pass people in narrow corridors, combining learned sidestepping with model-based navigation.</p></div>
      </li>
    </ul>
  </section>

  <div class="home-details">
    <section class="home-news" aria-labelledby="news">
      <h2 id="news">News</h2>
      <div class="news-box">
        <div class="news-item">
          <time datetime="2026-11">Nov 2026</time>
          <p>I accepted a research assistant position at the National University of Singapore.</p>
        </div>
        <div class="news-item">
          <time datetime="2026-09">Sep 2026</time>
          <p><a href="https://psi-lab.ai/SIMPLE">SIMPLE</a> was accepted to <strong>CoRL 2026</strong>.</p>
        </div>
        <div class="news-item">
          <time datetime="2026-05-29">May 2026</time>
          <p><a href="https://psi-lab.ai/Psi0">Ψ₀</a> received the <span class="award-context">CVPR 2026 · 3D-LLM/VLA Workshop</span> <strong class="award-highlight">Best Paper Award</strong>.</p>
        </div>
        <div class="news-item">
          <time datetime="2026-05-01">May 2026</time>
          <p><a href="https://psi-lab.ai/Psi0">Ψ₀</a> accepted to <strong>RSS 2026</strong>.</p>
        </div>
      </div>
      <details class="news-archive">
        <summary>More updates</summary>
        <div class="news-item">
          <time datetime="2026-06">Jun 2026</time>
          <p>Our paper <a href="https://psi-lab.ai/SIMPLE">SIMPLE</a> has been released.</p>
        </div>
        <div class="news-item">
          <time datetime="2026-03">Mar 2026</time>
          <p>Our paper <a href="https://psi-lab.ai/Psi0">Ψ₀</a> has been released.</p>
        </div>
      </details>
    </section>

    <div class="home-background">
      <section aria-labelledby="education">
        <h2 id="education">Education</h2>
        <div class="education-entry">
          <p class="detail-label">Soochow University</p>
          <p class="detail-value">B.Eng. in Robotics Engineering</p>
          <p class="detail-dates"><time datetime="2022-09">Sep 2022</time> – <time datetime="2026-07">Jul 2026</time></p>
        </div>
      </section>

      <section aria-labelledby="contact">
        <h2 id="contact">Contact</h2>
        <p class="contact-note">For research collaborations or questions about the benchmarks, email me at</p>
        <a href="mailto:zhenhaoni4@gmail.com">zhenhaoni4@gmail.com</a>
      </section>
    </div>
  </div>
</div>
