---
layout: page
permalink: /blog/
title: notes
nav: true
nav_order: 1
---

<ul class="post-list">
  {% for post in site.posts %}
    <li style="padding-top: 0.85rem; padding-bottom: 0.85rem;">
      <a class="post-title" href="{{ post.url | relative_url }}">{{ post.title }}</a>
    </li>
  {% endfor %}
</ul>
