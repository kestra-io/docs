<template>
    <nav
        id="top-bar"
        ref="navbar"
        class="navbar navbar-expand-xl fixed-top"
        aria-label="Menu"
        :class="{
            open: isOpen,
            // Keep the background state tied to the actual window scroll only.
            scrolled: isScrolled,
        }"
    >
        <div class="container-xl">
            <a
                class="navbar-brand"
                href="/"
                @click="logoClick"
                @contextmenu.prevent="showDownloadLogosModal"
            >
                <div class="logo-dark" v-html="LogoWhite" />
                <div class="logo-light" v-html="LogoBlack" />
            </a>

            <div
                class="download-logos-container"
                v-if="showDownloadLogos"
                @click="closeDownloadLogosModal"
            >
                <div class="download-logos" @click.stop>
                    <img
                        width="24px"
                        height="24px"
                        loading="lazy"
                        class="close-icon"
                        src="/landing/header-menu/window-close.svg"
                        alt="close"
                        @click="closeDownloadLogosModal"
                    />
                    <p class="title">Looking for our logo?</p>
                    <img
                        width="236px"
                        height="123px"
                        loading="lazy"
                        class="img-fluid"
                        src="/landing/header-menu/download-logo.svg"
                        alt="Looking for our logo"
                    />
                    <a
                        download
                        class="btn btn-animated btn-purple-animated mt-2"
                        href="/kestra-logo-kit.zip"
                    >
                        Download Logo Pack
                    </a>
                </div>
            </div>

            <div
                class="header-actions d-flex align-items-center ms-auto order-xl-last"
            >
                <a
                    @click="globalClick(true)"
                    href="https://kestra.io/slack"
                    target="_blank"
                    class="d-none d-lg-inline-flex d-xl-none d-xxl-inline-flex align-items-center slack-link me-2"
                    aria-label="Slack"
                >
                    <Slack
                        class="slack-icon"
                        :class="{
                            'slack-icon--dark': isScrolled || isOpen,
                        }"
                    />
                </a>
                <GithubButton
                    :small="true"
                    class="d-none d-lg-inline-block"
                />
                <a
                    @click="globalClick(true)"
                    class="d-none d-md-inline-block btn btn-sm btn-secondary me-2"
                    href="/demo"
                >
                    <span>Contact Sales</span>
                </a>
                <a
                    @click="globalClick(true)"
                    class="d-none d-sm-inline-block btn btn-primary btn-sm get-started"
                    href="/get-started"
                >
                    <span>Get Started</span>
                </a>
                <button
                    type="button"
                    @click="globalClick(true)"
                    id="header-search-button"
                    class="btn btn-sm icon-button p-0 ms-2"
                    data-modal-target="#search-modal"
                    title="Search"
                    aria-label="Search"
                >
                    <Magnify />
                </button>
                <button
                    class="navbar-toggler d-flex d-xl-none align-items-center gap-2 ms-2"
                    @click="globalClick(isOpen)"
                    type="button"
                    aria-controls="main-header"
                    :aria-expanded="isOpen"
                    aria-label="Toggle navigation"
                >
                    <span class="menu-text">{{
                        isOpen ? "Close" : "Menu"
                    }}</span>
                    <Segment v-if="!isOpen" class="icon-segment" />
                    <MenuIcon v-if="!isOpen" class="icon-even" />
                    <Close v-if="isOpen" />
                </button>
            </div>

            <div
                ref="mobilePanel"
                class="navbar-collapse"
                :class="{ show: isOpen }"
                :style="isOpen && mobilePanelTop ? { '--panel-top': `${mobilePanelTop}px` } : undefined"
                id="main-header"
            >
                <ul class="navbar-nav me-auto mb-2 mb-xl-0 ms-xl-3">
                    <template v-for="menu in nav" :key="menu.id">
                    <li v-if="'link' in menu" class="nav-item">
                        <a
                            class="nav-link"
                            :href="menu.link"
                            @click="globalClick(true)"
                        >
                            <span>{{ menu.label }}</span>
                        </a>
                    </li>
                    <li
                        v-else
                        class="nav-item dropdown"
                        @mouseover="mouseOver(menu.id, $event)"
                        @mouseleave="mouseOut(menu.id)"
                    >
                        <button
                            type="button"
                            :id="`trigger-${menu.id}`"
                            class="nav-link dropdown-toggle"
                            :class="{ show: isMenuOpen(menu.id) }"
                            :aria-expanded="isMenuOpen(menu.id)"
                            :aria-controls="isMobile ? undefined : menu.id"
                            @click="onTriggerClick(menu.id, $event)"
                            @keydown="onTriggerKeydown(menu.id, $event)"
                        >
                            {{ menu.label }}
                            <ChevronDown
                                class="d-inline-block dropdown-chevron"
                            />
                        </button>
                        <div
                            class="dropdown-menu d-xl-none"
                            :class="{ show: isMenuOpen(menu.id) }"
                        >
                            <template
                                v-for="(column, columnIndex) in menu.columns"
                                :key="columnIndex"
                            >
                                <ul
                                    v-for="(group, groupIndex) in column"
                                    :key="groupIndex"
                                    class="dropdown-column"
                                >
                                    <p v-if="group.heading" class="column-caption">
                                        {{ group.heading }}
                                    </p>
                                    <li v-for="item in group.items" :key="item.title">
                                        <a
                                            class="dropdown-item"
                                            :href="item.link"
                                            :target="item.external ? '_blank' : undefined"
                                            :rel="item.external ? 'noopener' : undefined"
                                            @click="globalClick(true)"
                                        >
                                            <div class="item-row">
                                                <span>{{ item.title }}</span>
                                                <OpenInNew
                                                    v-if="item.external"
                                                    class="external-link-icon"
                                                />
                                                <strong
                                                    v-if="item.tag"
                                                    class="tag"
                                                    :class="{ hiring: item.tag === 'Hiring!', new: item.tag === 'New' }"
                                                    >{{ item.tag }}</strong
                                                >
                                            </div>
                                        </a>
                                    </li>
                                </ul>
                            </template>
                            <ul v-if="menu.rail" class="dropdown-column dropdown-rail">
                                <li v-for="card in menu.rail" :key="card.title">
                                    <a
                                        class="dropdown-item"
                                        :href="card.link"
                                        :target="card.external ? '_blank' : undefined"
                                        :rel="card.external ? 'noopener' : undefined"
                                        @click="globalClick(true)"
                                    >
                                        <div class="item-row">
                                            <span>{{ card.title }}</span>
                                        </div>
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </li>
                    </template>
                </ul>

                <div class="mobile-social d-xl-none">
                    <GithubButton />
                    <a
                        @click="globalClick(true)"
                        href="https://kestra.io/slack"
                        target="_blank"
                        class="btn btn-sm btn-outline-dark d-flex align-items-center gap-2"
                    >
                        <span
                            class="slack-icon slack-icon--dark slack-icon--hover"
                            v-html="SlackIcon"
                        />
                        <span>Join us on Slack</span>
                    </a>
                </div>

                <div class="mobile-cta d-xl-none">
                    <a
                        @click="globalClick(true)"
                        class="btn btn-secondary"
                        href="/demo"
                    >
                        Contact Sales
                    </a>
                    <a
                        @click="globalClick(true)"
                        class="btn btn-primary"
                        href="/get-started"
                    >
                        Get Started
                    </a>
                </div>
            </div>
        </div>

        <div
            class="d-xl-block d-none menu-container"
            :style="{ opacity: showMenu || mouseoverMenu ? 100 : 0 }"
        >
            <div class="menu-shadow-container">
                <div
                    :style="{
                        transform: `translateX(${headerMenuTranslateX}) rotateX(-15deg)`,
                        width: headerMenuSize.width,
                        height: headerMenuSize.height,
                        pointerEvents: headerMenuPointerEvents,
                    }"
                    ref="headerMenu"
                    class="header-menu"
                    @mouseover="mouseOverMenu"
                    @mouseleave="mouseLeaveMenu"
                >
                    <div class="header-menu-card">
                        <div
                            v-for="menu in menus"
                            :key="menu.id"
                            :id="menu.id"
                            class="header-menu-card-section"
                        >
                            <div class="header-menu-content">
                                <div class="menu-columns">
                                    <div
                                        v-for="(column, columnIndex) in menu.columns"
                                        :key="columnIndex"
                                        class="menu-column"
                                    >
                                        <div
                                            v-for="(group, groupIndex) in column"
                                            :key="groupIndex"
                                            class="menu-group"
                                        >
                                            <p
                                                v-if="group.heading"
                                                class="menu-group-heading"
                                            >
                                                {{ group.heading }}
                                            </p>
                                            <ul>
                                                <li
                                                    v-for="item in group.items"
                                                    :key="item.title"
                                                >
                                                    <a
                                                        class="dropdown-item"
                                                        :class="{ plain: !item.description }"
                                                        :href="item.link"
                                                        :target="item.external ? '_blank' : undefined"
                                                        :rel="item.external ? 'noopener' : undefined"
                                                        @click="globalClick(true)"
                                                        @keydown="onMenuKeydown(menu.id, $event)"
                                                    >
                                                        <span class="item-text">
                                                            <span class="item-title">
                                                                {{ item.title }}
                                                                <strong
                                                                    v-if="item.tag"
                                                                    class="tag"
                                                                    :class="{ hiring: item.tag === 'Hiring!', new: item.tag === 'New' }"
                                                                    >{{ item.tag }}</strong
                                                                >
                                                                <ArrowTopRight
                                                                    v-if="item.external"
                                                                    class="hover-arrow"
                                                                />
                                                                <ArrowRight v-else class="hover-arrow" />
                                                            </span>
                                                            <span
                                                                v-if="item.description"
                                                                class="item-description"
                                                                >{{ item.description }}</span
                                                            >
                                                        </span>
                                                    </a>
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                                <div v-if="menu.rail" class="menu-rail">
                                    <a
                                        v-for="card in menu.rail"
                                        :key="card.title"
                                        class="rail-card"
                                        :href="card.link"
                                        :target="card.external ? '_blank' : undefined"
                                        :rel="card.external ? 'noopener' : undefined"
                                        @click="globalClick(true)"
                                        @keydown="onMenuKeydown(menu.id, $event)"
                                    >
                                        <strong v-if="card.badge" class="tag">{{
                                            card.badge
                                        }}</strong>
                                        <span class="rail-title"
                                            >{{ card.title }} <ArrowRight class="hover-arrow"
                                        /></span>
                                        <span class="rail-description">{{
                                            card.description
                                        }}</span>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </nav>
</template>

<script setup lang="ts">
    import { ref, onMounted, watch, nextTick } from "vue"
    import { useEventListener } from "@vueuse/core"
    import ChevronDown from "vue-material-design-icons/ChevronDown.vue"
    import GithubButton from "~/components/layout/GithubButton.vue"
    import Magnify from "vue-material-design-icons/Magnify.vue"
    import Close from "vue-material-design-icons/Close.vue"
    import OpenInNew from "vue-material-design-icons/OpenInNew.vue"
    import ArrowTopRight from "vue-material-design-icons/ArrowTopRight.vue"
    import Segment from "vue-material-design-icons/Segment.vue"
    import MenuIcon from "vue-material-design-icons/Menu.vue"
    import Slack from "vue-material-design-icons/Slack.vue"
    import ArrowRight from "vue-material-design-icons/ArrowRight.vue"
    import { menus, nav } from "~/utils/menu-items"
    import { openModal } from "~/utils/modal"
    import LogoBlack from "~/assets/logo-black.svg?raw"
    import LogoWhite from "~/assets/logo-white.svg?raw"
    import SlackIcon from "~/assets/socials/slack.svg?raw"

    const props = defineProps<{
        scrolled?: boolean
        transparentHeader?: boolean
    }>()

    const isOpen = ref(false)
    const mobilePanel = ref<HTMLElement | null>(null)
    const mobilePanelTop = ref(0)

    watch(isOpen, async (open) => {
        if (!open) return
        await nextTick()
        mobilePanelTop.value = mobilePanel.value?.getBoundingClientRect().top ?? 0
    })
    const showDownloadLogos = ref(false)
    const showMenu = ref(false)
    const showMenuId = ref<string | null>(null)
    const headerMenuTranslateX = ref("50vw")
    const mouseoverMenu = ref(false)
    const headerMenuSize = ref({
        width: "0px",
        height: "0px",
    })
    const headerMenuPointerEvents = ref<"none" | "auto">("none")
    const headerMenu = ref<HTMLElement | null>(null)
    const menuHeights = ref<Record<string, string>>({})
    const navbar = ref<HTMLElement | null>(null)
    const isMobile = ref(false)
    const isScrolled = ref(false)
    const closeMenuTimeout = ref<ReturnType<typeof setTimeout> | null>(null)

    function isEditable(target: EventTarget | null): boolean {
        const el = target instanceof HTMLElement ? target : null
        if (!el) return false
        return (
            el.tagName === "INPUT" ||
            el.tagName === "TEXTAREA" ||
            el.tagName === "SELECT" ||
            el.isContentEditable
        )
    }

    function handleShortcut(e: KeyboardEvent) {
        if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
        if (isEditable(e.target)) return
        if (e.key.toLowerCase() === "a") {
            e.preventDefault()
            openModal("#search-ai-modal")
        }
    }

    onMounted(() => {
        nextTick(() => {
            measureAllMenuHeights()
        })

        document.fonts?.ready.then(() => measureAllMenuHeights())

        const syncMobileState = () => {
            isMobile.value = window.innerWidth <= 1199
            if (!isMobile.value && isOpen.value) {
                isOpen.value = false
                closeDesktopMenu()
            }
        }

        const syncScrollState = () => {
            isScrolled.value = window.scrollY > 0
        }

        syncMobileState()
        syncScrollState()

        useEventListener(window, "resize", syncMobileState)
        useEventListener(window, "scroll", syncScrollState, { passive: true })
        useEventListener(window, "keydown", handleShortcut)
    })

    watch(
        () => props.transparentHeader,
        (to) => {
            globalClick(true)
        },
        { deep: true },
    )

    function mouseOverMenu() {
        if (closeMenuTimeout.value) {
            clearTimeout(closeMenuTimeout.value)
            closeMenuTimeout.value = null
        }
        mouseoverMenu.value = true
        headerMenuPointerEvents.value = "auto"
    }

    function mouseLeaveMenu() {
        closeMenuTimeout.value = setTimeout(() => {
            showMenu.value = false
            mouseoverMenu.value = false
            showMenuId.value = null
            headerMenuPointerEvents.value = "none"
        }, 100)
    }

    function measureMenuHeight(id: string, width: string): string | null {
        const menu = headerMenu.value
        const card = menu?.querySelector<HTMLElement>(".header-menu-card")
        const section = document.getElementById(id)
        if (!menu || !card || !section) return null

        const fill = [
            section.querySelector<HTMLElement>(".header-menu-content"),
            ...section.querySelectorAll<HTMLElement>(".h-100"),
        ].filter((el): el is HTMLElement => el !== null)

        const touched = [menu, card, section, ...fill]
        const saved = touched.map((el) => el.style.cssText)

        menu.style.transition = "none"
        menu.style.width = width
        menu.style.height = card.style.height = "auto"
        section.style.position = "static"
        section.style.height = "auto"
        fill.forEach((el) => (el.style.height = "auto"))

        const height = `${menu.offsetHeight}px`

        touched.forEach((el, i) => (el.style.cssText = saved[i]))
        void menu.offsetHeight

        return height
    }

    function measureAllMenuHeights() {
        if (window.innerWidth <= 1199) return
        for (const menu of menus) {
            const height = measureMenuHeight(menu.id, menu.width)
            if (height) menuHeights.value[menu.id] = height
        }
    }

    function getMenuWidth(id: string): string {
        return menus.find((menu) => menu.id === id)?.width ?? "0px"
    }

    function isMenuOpen(id: string): boolean {
        return showMenuId.value === id && showMenu.value
    }

    function menuHeight(id: string): string {
        if (!menuHeights.value[id]) {
            const measured = measureMenuHeight(id, getMenuWidth(id))
            if (measured) menuHeights.value[id] = measured
        }
        return menuHeights.value[id] ?? "0px"
    }

    function mouseOver(id: string, event: MouseEvent) {
        if (window.innerWidth <= 1199) return

        if (closeMenuTimeout.value) {
            clearTimeout(closeMenuTimeout.value)
            closeMenuTimeout.value = null
        }

        const menu = document.getElementById(id)
        if (!menu) return

        if (showMenuId.value === id && showMenu.value) {
            headerMenuPointerEvents.value = "auto"
            return
        }

        document.querySelectorAll(".header-menu-card-section").forEach((el) => {
            el.classList.remove("opacity-100")
        })

        showMenu.value = true
        showMenuId.value = id
        mouseoverMenu.value = false
        headerMenuPointerEvents.value = "auto"
        headerMenuSize.value = {
            width: getMenuWidth(id),
            height: menuHeight(id),
        }

        const { left } = (
            event.currentTarget as HTMLElement
        ).getBoundingClientRect()
        const menuWidth = parseInt(headerMenuSize.value.width)
        const offset = 45
        const maxLeft = window.innerWidth - menuWidth - 16
        headerMenuTranslateX.value = `${Math.max(16, Math.min(left - offset, maxLeft))}px`

        menu.classList.add("opacity-100")
    }

    function mouseOut(id: string) {
        if (window.innerWidth > 1199) {
            let menu = document.getElementById(id)
            if (menu) {
                closeMenuTimeout.value = setTimeout(() => {
                    headerMenuPointerEvents.value = "none"
                    showMenu.value = false
                    showMenuId.value = null
                }, 150)
            }
        }
    }

    function globalClick(close?: boolean) {
        if (window.innerWidth < 1200) {
            isOpen.value = close === undefined ? !isOpen.value : !close
            if (!isOpen.value) closeMobileMenu()
            return
        }
        if (close) {
            showMenu.value = false
            mouseoverMenu.value = false
            showMenuId.value = null
            headerMenuPointerEvents.value = "none"
            if (navbar.value?.classList.contains("open")) {
                isOpen.value = false
                document.body.style.overflow = "unset"
                document.body.style.position = "unset"
                document.body.style.width = "unset"
            }
        } else {
            document.body.style.overflow = "hidden"
            document.body.style.position = "fixed"
            document.body.style.width = "100%"
            isOpen.value = !isOpen.value
        }
    }

    function logoClick() {
        globalClick(true)
    }

    function getDropdownItems(id: string): HTMLElement[] {
        const container = document.getElementById(id)
        if (!container) return []
        return Array.from(
            container.querySelectorAll<HTMLElement>(".dropdown-item, .rail-card"),
        )
    }

    function openDesktopMenu(id: string) {
        const trigger = document.getElementById(`trigger-${id}`)
        if (!trigger) return
        mouseOver(id, {
            currentTarget: trigger,
        } as unknown as MouseEvent)
    }

    function closeDesktopMenu() {
        if (closeMenuTimeout.value) {
            clearTimeout(closeMenuTimeout.value)
            closeMenuTimeout.value = null
        }
        showMenu.value = false
        showMenuId.value = null
        mouseoverMenu.value = false
        headerMenuPointerEvents.value = "none"
    }

    function closeMobileMenu() {
        showMenu.value = false
        showMenuId.value = null
    }

    function onTriggerClick(id: string, event: MouseEvent) {
        event.preventDefault()
        const isExpanded = showMenuId.value === id && showMenu.value
        if (isMobile.value) {
            showMenu.value = !isExpanded
            showMenuId.value = isExpanded ? null : id
            return
        }
        if (isExpanded) {
            closeDesktopMenu()
        } else {
            openDesktopMenu(id)
        }
    }

    function onTriggerKeydown(id: string, event: KeyboardEvent) {
        if (isMobile.value) return
        const isExpanded = showMenuId.value === id && showMenu.value
        const { key } = event

        if (key === "Escape" && isExpanded) {
            event.preventDefault()
            closeDesktopMenu()
        } else if (key === "ArrowDown" || key === "ArrowUp") {
            event.preventDefault()
            if (!isExpanded) openDesktopMenu(id)
            nextTick(() => {
                const items = getDropdownItems(id)
                items[key === "ArrowUp" ? items.length - 1 : 0]?.focus()
            })
        }
    }

    function onMenuKeydown(id: string, event: KeyboardEvent) {
        if (isMobile.value) return
        const items = getDropdownItems(id)
        if (!items.length) return

        const { key } = event
        const idx = items.indexOf(event.currentTarget as HTMLElement)
        const targets: Record<string, number> = {
            ArrowDown: (idx + 1) % items.length,
            ArrowUp: (idx - 1 + items.length) % items.length,
            Home: 0,
            End: items.length - 1,
        }

        if (key in targets) {
            event.preventDefault()
            items[targets[key]]?.focus()
        } else if (key === "Escape") {
            event.preventDefault()
            closeDesktopMenu()
            document.getElementById(`trigger-${id}`)?.focus()
        } else if (key === "Tab") {
            closeDesktopMenu()
        }
    }

    function showDownloadLogosModal(event: Event) {
        event.preventDefault()
        showDownloadLogos.value = true
    }

    function closeDownloadLogosModal() {
        showDownloadLogos.value = false
    }
</script>

<style lang="scss" scoped>
    @use "/src/assets/styles/buttons" as *;

    @mixin dark-nav-content($color: $white) {
        a.nav-link:not(.btn),
        button.nav-link:not(.btn),
        .nav-item a:not(.btn),
        .nav-item button:not(.btn),
        div.nav-items a:not(.btn),
        .navbar-toggler {
            color: $color;

            &:hover,
            &.show {
                background-color: rgba($color, 0.08);
                color: $color;
                border-radius: $border-radius;
            }
        }

        .material-design-icon {
            color: $color;

            &:hover {
                color: rgba($color, 0.83);
            }
        }
    }

    @mixin tag-badge {
        background: var(--ks-background-tag-category);
        padding: 2px 8px;
        border-radius: 40px;
        font-size: $font-size-xs;
        font-weight: 600;
        margin-left: 0.25rem;
        color: var(--ks-content-tag-category);

        &.hiring {
            background-color: var(--ks-background-alert-danger);
            color: var(--ks-content-alert-danger);
        }
    }

    $menu-hover-bg: color-mix(in srgb, var(--ks-content-primary) 4%, transparent);

    @mixin hover-square {
        position: relative;

        &::before {
            content: "";
            position: absolute;
            top: 50%;
            left: 11px;
            width: 6px;
            height: 6px;
            background: #f62e76;
            opacity: 0;
            transform: translate(-4px, -50%) scale(0.4);
            transition:
                opacity 0.15s ease,
                transform 0.2s ease;
        }

        &:hover::before,
        &:focus-visible::before {
            opacity: 1;
            transform: translateY(-50%);
        }
    }

    @mixin hover-arrow {
        :deep(.hover-arrow) {
            position: absolute;
            top: 50%;
            right: 14px;
            margin-top: -0.5em;
            line-height: 1;
            display: inline-flex;
            color: var(--ks-content-primary);
            opacity: 0;
            transform: translateX(-4px);
            transition:
                opacity 0.15s ease,
                transform 0.2s ease;
        }

        &:hover :deep(.hover-arrow),
        &:focus-visible :deep(.hover-arrow) {
            opacity: 1;
            transform: none;
        }
    }

    @mixin new-tag {
        &.new {
            padding: 1px 7px;
            border: 1px solid transparent;
            border-radius: 6px;
            background:
                linear-gradient(var(--ks-background-primary), var(--ks-background-primary)) padding-box,
                linear-gradient(90deg, #f62e76, #8405ff 55%, #2bc6ff) border-box;
            color: var(--ks-content-primary);
            font-family: $font-family-monospace;
            font-size: 0.6875rem;
            font-weight: 500;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
    }

    @mixin neutral-tag {
        background: transparent;
        border: 1px solid var(--ks-border-primary);
        color: var(--ks-content-secondary);
        padding: 1px 7px;
    }

    nav {
        transform: translateY(0);
        max-height: 67px;
        width: 100vw;
        max-width: 100%;
        background-color: transparent;
        color: var(--ks-content-primary);
        transition: background-color 250ms ease-in-out;
        z-index: 1030;
        @include media-breakpoint-down(xl) {
            padding: 0;
        }

        &.scrolled,
        &.open {
            @supports (backdrop-filter: none) {
                background-color: var(--ks-background-header);
                -webkit-backdrop-filter: $menu-backdrop-filter;
                backdrop-filter: $menu-backdrop-filter;
                transition: background-color 250ms ease-in-out;
            }

            @include media-breakpoint-down(xl) {
                @supports not (backdrop-filter: none) {
                    background-color: var(--ks-background-primary);
                }
            }
        }

        &.open {
            @include media-breakpoint-down(xl) {
                background-color: var(--ks-background-body);
            }
        }

        .container-xl {
            @include media-breakpoint-down(xxl) {
                .navbar-brand {
                    margin: 0 0.5rem 0 0;
                }
            }

            @include media-breakpoint-down(xl) {
                padding: 0;

                .navbar-brand {
                    margin: 0 0 calc($spacer * 0.75) $spacer;
                }

                .header-actions {
                    margin: 0 $spacer 0 0;
                    gap: 0.5rem;

                    span.menu-text {
                        margin-top: calc($spacer * 0.3);
                        color: var(--ks-content-tertiary) !important;
                    }

                    .btn {
                        margin-bottom: 0;
                    }
                }
            }

            .download-logos-container {
                position: fixed;
                inset: 0;
                height: 100vh;
                z-index: 4;

                .download-logos {
                    position: fixed;
                    top: 100%;
                    left: 14%;
                    border-radius: calc($border-radius-lg * 2);
                    border: $block-border;
                    display: flex;
                    flex-direction: column;
                    gap: $spacer;
                    padding: calc($spacer * 2);
                    background-color: var(--ks-background-primary);
                    transition-duration: 1s;
                    z-index: 5;

                    @include media-breakpoint-down(xl) {
                        left: 5%;
                        top: 110%;
                    }

                    p.title {
                        font-size: $font-size-md;
                    }

                    .close-icon {
                        position: absolute;
                        top: $rem-1;
                        right: $rem-1;
                        cursor: pointer;
                    }
                }
            }
        }

        a.nav-link,
        button.nav-link {
            display: flex !important;
            align-items: center;
            gap: 4px;
            color: var(--ks-content-primary);
            font-size: $font-size-base;
            font-weight: 600;
            padding: 3px;
            padding-left: 12px !important;
            border-radius: $border-radius;
            transition: background-color 0.2s ease;

            &[type="button"] {
                appearance: none;
                background: transparent;
                border: 0;
                box-shadow: none;
                cursor: pointer;
                font-family: inherit;
                justify-content: flex-start;
                line-height: inherit;
                margin: 0;
                text-align: left;
                text-decoration: none;
                white-space: nowrap;
            }

            @include media-breakpoint-between(xl, xxl) {
                font-size: $font-size-sm;
                padding-left: 4px !important;
                gap: 2px;
            }

            &:hover,
            &.show {
                @include media-breakpoint-up(xl) {
                    background-color: var(--ks-background-tertiary);
                    border-color: var(--ks-border-primary);
                }
            }

            &:focus-visible {
                outline: 2px solid currentColor;
                outline-offset: 2px;
                border-radius: $border-radius;
            }

            .dropdown-chevron {
                font-size: 18px;
                display: flex;
                align-items: center;
                pointer-events: none;
                transition: transform 0.3s ease;

                :deep(.material-design-icon__svg) {
                    bottom: -1px !important;
                }
            }
        }

        div.header-actions {
            flex-shrink: 0;
            white-space: nowrap;

            @include media-breakpoint-up(xl) {
                padding-left: 1.5rem;
            }

            > a,
            > button,
            > :deep(.github-button-wrapper) {
                flex-shrink: 0;
            }

            .icon-button,
            .navbar-toggler {
                :deep(.material-design-icon) {
                    width: calc($spacer * 1.5);
                    height: calc($spacer * 1.5);

                    .material-design-icon__svg {
                        width: calc($spacer * 1.5);
                        height: calc($spacer * 1.5);
                    }
                }
            }

            a,
            button {
                &:focus-visible {
                    outline: 2px solid currentColor;
                    outline-offset: 2px;
                    border-radius: $border-radius;
                }
            }

            .btn.icon-button {
                font-size: 1.5rem;
                color: var(--ks-content-primary);

                &:hover {
                    color: var(--ks-content-color-highlight);
                }
            }

            .slack-link {
                padding: 0.25rem;
            }

@include media-breakpoint-between(xl, xxl) {
                .btn:not(.icon-button) {
                    padding-inline: 0.5rem;
                    font-size: $font-size-sm;
                }
            }

            :deep(.github-button-wrapper) {
                margin-bottom: 0 !important;
            }
        }

        .navbar-toggler {
            border: 0;
            font-family: $font-family-monospace;
            font-size: $font-size-sm;
            padding-right: 0;

            &:focus {
                box-shadow: none;
            }

            &:focus-visible {
                outline: 2px solid currentColor;
                outline-offset: 2px;
                border-radius: $border-radius;
            }
        }

        .navbar-collapse {
            max-width: 100%;

            // Closed with `display: none`, and `allow-discrete` keeps the fade
            // that a bare `display` toggle would lose. The obvious
            // `visibility: hidden` instead costs layout for this panel's ~270
            // descendants on every mobile page load, which lighthouse reads as
            // TBT; `display: none` skips the subtree the way bootstrap's
            // `.collapse` did.
            @include media-breakpoint-down(xl) {
                display: none;
                opacity: 0;
                overflow-y: auto;
                overflow-x: hidden;
                background: var(--ks-background-body);
                margin-top: -0.25rem;
                transition:
                    opacity 0.1s ease-in-out,
                    display 0.1s allow-discrete;

                &.show {
                    display: flex;
                    flex-direction: column;
                    align-items: stretch;
                    max-height: calc(100dvh - var(--panel-top, 4rem));
                    min-height: calc(100dvh - var(--panel-top, 4rem));

                    > * {
                        flex-shrink: 0;
                        width: 100%;
                    }
                    opacity: 1;
                    transition:
                        opacity 0.25s ease-in-out,
                        display 0.25s allow-discrete;
                }

                @starting-style {
                    &.show {
                        opacity: 0;
                    }
                }
            }

            ul.navbar-nav li {
                a.dropdown-item {
                    white-space: unset;
                    padding: 11px 24px;
                }

                @include media-breakpoint-between(xl, xxl) {
                    font-size: $font-size-md;
                }

                a.nav-link,
                button.nav-link {
                    border-radius: $border-radius;
                    white-space: nowrap;

                    span.material-design-icon {
                        transition: all 0.2s cubic-bezier(1, 0.25, 0.25, 0.8);
                        will-change: scaleY, top;

                        &.show {
                            top: 4px;
                            transform: scaleY(-1);
                        }
                    }

                    @include media-breakpoint-down(xl) {
                        display: flex;
                        width: 100%;
                        justify-content: space-between;
                        border-radius: 0;
                        color: var(--ks-content-primary) !important;
                        font-size: $font-size-base !important;
                        font-weight: 600;
                        padding: 14px 24px !important;
                        background-color: transparent !important;
                        border-bottom: $block-border !important;
                    }

                    &::after {
                        display: none;
                    }

                    &.show {
                        .dropdown-chevron {
                            transform: rotate(180deg) translateY(-2px);
                        }
                    }
                }

                .dropdown-menu {
                    padding: 0 calc($spacer * 1.875) calc($spacer * 1.875);
                    margin-top: 10px;

                    &.show {
                        @include media-breakpoint-down(xl) {
                            border-radius: 0;
                            display: block;
                            border: none;
                            padding: 0 !important;
                            background: transparent;
                            margin-top: 0;
                        }
                    }

                    .dropdown-column {
                        padding-bottom: 0;
                        display: flex;
                        flex-direction: column;
                        list-style: none;
                        padding-left: 0;
                        min-width: 312px;
                        background-color: var(--ks-background-secondary);

                        &:last-child {
                            padding-bottom: 8px;
                        }

                        &.dropdown-rail {
                            position: relative;
                            padding: 8px 0;

                            &::before {
                                content: "";
                                position: absolute;
                                top: 0;
                                left: 24px;
                                right: 24px;
                                height: 1px;
                                background: color-mix(in srgb, var(--ks-content-primary) 8%, transparent);
                            }

                            a.dropdown-item {

                                span {
                                    font-weight: 400;
                                    color: var(--ks-content-secondary);
                                }
                            }
                        }

                        .column-caption {
                            font-size: $font-size-xs;
                            font-weight: 400;
                            letter-spacing: 0.08em;
                            margin: 0;
                            padding: 16px 24px 4px;
                            text-transform: uppercase;
                            color: var(--ks-content-tertiary);
                        }
                    }

                    li {
                        color: var(--ks-content-primary);
                        border: 0 !important;

                        &:not(:last-of-type) {
                            border-bottom: none !important;
                        }

                        .item-row {
                            display: flex;
                            align-items: center;
                            gap: 1rem;
                        }

                        .dropdown-item {
                            --ks-dropdown-link-hover-color: var(--ks-icon-colr);
                            --ks-dropdown-link-hover-bg: $menu-hover-bg;
                            --ks-dropdown-link-active-color: var(
                                --ks-content-color-highlight
                            );
                            --ks-dropdown-link-active-bg: $menu-hover-bg;

                            &:last-child {
                                margin-bottom: 0;
                            }

                            span {
                                display: inline-block;
                                font-size: 15px;
                                font-weight: 500;
                                line-height: 1.37rem;
                                flex-shrink: 0;
                                color: var(--ks-content-primary);
                            }

                            strong.tag {
                                @include tag-badge;

                                &:not(.hiring) {
                                    @include neutral-tag;
                                }

                                @include new-tag;
                            }

                            :deep(.material-design-icon__svg) {
                                color: var(--ks-content-secondary);
                                font-size: 1.25rem;
                            }
                        }
                    }
                }
            }

        }

        .mobile-social {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            padding: 24px;
        }

        .mobile-cta {
            position: sticky;
            bottom: 0;
            margin-top: auto;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            padding: 12px 24px calc(12px + env(safe-area-inset-bottom));
            background: var(--ks-background-body);
            border-top: 1px solid
                color-mix(in srgb, var(--ks-content-primary) 8%, transparent);

            .btn {
                padding: 10px 12px;
                font-size: $font-size-sm;
                white-space: nowrap;
            }
        }

        @at-root html.light & .navbar-brand {
            .logo-dark {
                display: none;
            }

            .logo-light {
                display: block;
            }
        }

        @at-root html.dark & .navbar-brand {
            .logo-dark {
                display: block;
            }

            .logo-light {
                display: none;
            }
        }

        @at-root {
            html.light
                body[data-header-theme="dark"]
                &:not(.scrolled):not(.open) {
                .navbar-brand {
                    .logo-dark {
                        display: block;
                    }

                    .logo-light {
                        display: none;
                    }
                }

                @include dark-nav-content;

                .btn-secondary {
                    @include btn-secondary-dark-surface;
                }

                .slack-link .slack-icon :deep(svg) {
                    filter: brightness(0) invert(1);
                }
            }

            html.dark
                body[data-header-theme="light"]
                &:not(.scrolled):not(.open) {
                .navbar-brand {
                    .logo-dark {
                        display: none;
                    }

                    .logo-light {
                        display: block;
                    }
                }

                @include dark-nav-content($black);

                .btn-secondary {
                    @include btn-secondary-light-surface;
                }
            }

            body[data-header-theme="darkBg"] &:not(.scrolled):not(.open) {
                background-color: var(--header-dark-bg, #0a0b0d);

                .navbar-brand {
                    .logo-dark {
                        display: block !important;
                    }

                    .logo-light {
                        display: none !important;
                    }
                }

                @include dark-nav-content;

                .btn-secondary {
                    @include btn-secondary-dark-surface;
                }

                .slack-link .slack-icon :deep(svg) {
                    filter: brightness(0) invert(1);
                }
            }

            // Pages that set body[data-header-clean] (the homepage) get a
            // quieter menu: a plain opaque bar, with a hairline once scrolled
            // instead of the blur, a smaller logo, flat buttons and a bare
            // GitHub star count.
            // The even menu icon is the clean menu's only.
            .navbar-toggler .icon-even {
                display: none;
            }

            body[data-header-clean] & {
                // The menu button, on a phone or tablet: a tile like the
                // search one beside it, in the site's typeface, with an even
                // three-line icon.
                .navbar-toggler {
                    gap: 0.375rem !important;
                    // The buttons' height, as the search tile.
                    height: 38px;
                    padding: 0 0.75rem;
                    border-radius: 0.5rem;
                    background: #2a2a30;
                    font-family: inherit;
                    font-size: 0.9375rem;
                    font-weight: 500;
                    line-height: 1.461;
                    color: #ffffff;

                    &:hover {
                        background: #36363d;
                    }

                    span.menu-text {
                        margin-top: 0;
                        color: inherit !important;
                    }

                    .icon-segment {
                        display: none;
                    }

                    .icon-even {
                        display: inline-flex;
                    }

                    :deep(.material-design-icon),
                    :deep(.material-design-icon__svg) {
                        width: 1.125rem;
                        height: 1.125rem;
                    }
                }

                // Opaque from the top, so nothing shows through while the
                // background would otherwise fade in on the first scroll.
                &,
                &.scrolled:not(.open) {
                    background-color: var(--ks-background-body);
                    -webkit-backdrop-filter: none;
                    backdrop-filter: none;
                }

                &.scrolled:not(.open) {
                    box-shadow: 0 1px 0 var(--ks-border-primary);
                }

                .navbar-brand :deep(svg) {
                    width: 132px;
                }

                .header-actions {
                    .btn {
                        padding: 0.5rem 0.875rem;
                        border: 0;
                        border-radius: 0.5rem;
                        // A step up from the default, closer to the links.
                        font-size: 0.9375rem;
                        font-weight: 500;
                        line-height: 1.461;
                        box-shadow: none;
                    }

                    .btn-secondary {
                        --ks-background-button-secondary: #eeeef1;
                        --ks-background-button-secondary-hover: #e2e2e7;
                        --ks-content-btn-secondary-hover: var(--ks-content-primary);
                        color: var(--ks-content-primary) !important;
                    }

                    .btn-primary,
                    .btn-primary:hover {
                        background: var(--ks-background-button-primary);
                    }

                    .btn-primary:hover {
                        filter: brightness(1.1);
                    }

                    // Slack and search as square grey buttons, as tall as
                    // Contact Sales.
                    .slack-link,
                    .btn.icon-button {
                        align-items: center;
                        justify-content: center;
                        width: 2.375rem;
                        height: 2.375rem;
                        padding: 0 !important;
                        border-radius: 0.5rem;
                        background: #eeeef1;
                        color: var(--ks-content-primary);
                        transition: background-color 0.2s ease;

                        &:hover {
                            background: #e2e2e7;
                            color: var(--ks-content-primary);
                        }
                    }

                    .btn.icon-button {
                        display: inline-flex;
                    }

                    // GitHub, Slack and search all come from Material Design
                    // Icons, drawn in the same 18px box and centered.
                    .btn.icon-button :deep(.material-design-icon),
                    .slack-icon {
                        display: flex;
                        width: 18px;
                        height: 18px;
                    }

                    .btn.icon-button :deep(svg),
                    .slack-icon :deep(svg) {
                        position: static;
                        display: block;
                        width: 18px;
                        height: 18px;
                    }

                    // GitHub first, then Slack.
                    :deep(.github-button-wrapper) {
                        order: -1;
                        margin: 0 0.75rem 0 0 !important;
                    }

                    :deep(.github-button) {
                        align-items: center;
                        width: auto;
                        min-height: 0;
                        border: 0;
                        color: var(--ks-content-primary);
                        font-size: 0.8125rem;
                        font-weight: 500;

                        .left-part,
                        .right-part {
                            min-width: 0;
                            background: none;
                            color: inherit !important;
                        }

                        .left-part {
                            flex: none;
                            margin-right: 0.375rem;

                            .material-design-icon {
                                display: flex;
                                width: 18px;
                                height: 18px;
                            }

                            svg {
                                position: static;
                                display: block;
                                width: 18px;
                                height: 18px;
                            }
                        }

                        .star-text {
                            display: none;
                        }
                    }
                }

                @at-root html.dark & .header-actions {
                    .btn-secondary {
                        --ks-background-button-secondary: #2a2a30;
                        --ks-background-button-secondary-hover: #36363d;
                    }

                    .slack-link,
                    .btn.icon-button {
                        background: #2a2a30;

                        &:hover {
                            background: #36363d;
                        }
                    }
                }
            }

            // At the very top of a dark hero that runs up under it (the
            // homepage's, which sets data-header-clear), the menu is clear:
            // no fill, no hairline, the hero shows through. It fills in and
            // draws its hairline as soon as the page scrolls.
            body[data-header-clear][data-header-over-dark]
                &:not(.open):not(.scrolled),
            body[data-header-clean][data-header-theme="dark"]
                &:not(.open):not(.scrolled) {
                background-color: transparent !important;
                box-shadow: none !important;
            }

            // A page section marked [data-header-dark] is under the menu: the
            // menu turns dark with it, scrolled or not.
            body[data-header-over-dark] &:not(.open),
            body[data-header-over-dark] &.scrolled:not(.open),
            body[data-header-clean]:is([data-header-theme="dark"], [data-header-theme="darkBg"])
                &:not(.scrolled):not(.open) {
                background-color: #111114;
                -webkit-backdrop-filter: none;
                backdrop-filter: none;
                box-shadow: 0 1px 0 #2c2b31;

                .navbar-brand {
                    .logo-dark {
                        display: block !important;
                    }

                    .logo-light {
                        display: none !important;
                    }
                }

                @include dark-nav-content;

                .btn-secondary {
                    @include btn-secondary-dark-surface;
                }

                .slack-link .slack-icon :deep(svg) {
                    filter: brightness(0) invert(1);
                }

                .header-actions {
                    .btn-secondary {
                        --ks-background-button-secondary: #2a2a30;
                        --ks-background-button-secondary-hover: #36363d;
                        --ks-content-btn-secondary-hover: #ffffff;
                        color: #ffffff !important;
                    }

                    :deep(.github-button) {
                        color: #ffffff;
                    }

                    .slack-link,
                    .btn.icon-button {
                        background: #2a2a30;
                        color: #ffffff;

                        &:hover {
                            background: #36363d;
                        }
                    }
                }
            }

            body[data-header-clean][data-header-theme="darkBg"]
                &:not(.scrolled):not(.open) {
                background-color: var(--header-dark-bg, #111114);
            }

            html.dark & {
                @include dark-nav-content;

                .btn-secondary {
                    @include btn-secondary-dark-surface;
                }

                .slack-link .slack-icon :deep(svg) {
                    filter: brightness(0) invert(1);
                }

                .mobile-social .btn-outline-dark {
                    color: $white;
                    border-color: $white;

                    &:hover,
                    &:focus,
                    &:active {
                        color: $black;
                        background-color: $white;
                        border-color: $white;
                    }

                    .slack-icon :deep(svg) {
                        filter: brightness(0) invert(1);
                    }

                    &:hover .slack-icon :deep(svg),
                    &:focus .slack-icon :deep(svg),
                    &:active .slack-icon :deep(svg) {
                        filter: brightness(0);
                    }
                }
            }
        }

        .menu-container {
            position: absolute;
            top: calc(100% - 14px);
            left: 0;
            z-index: 1;
            perspective: 2000px;
            transition: opacity 450ms;
            pointer-events: none;

            .menu-shadow-container {
                position: absolute;
                inset: 0;

                .header-menu {
                    display: inline-block;
                    padding-top: 10px;
                    transform-origin: 50% -50px;
                    transition:
                        height 350ms,
                        width 250ms;
                    z-index: 2;
                    position: absolute;
                    top: -2px;
                    left: 0;
                    pointer-events: none;

                    .header-menu-card {
                        width: 100%;
                        height: 100%;
                        position: relative;
                        z-index: 1;
                        border-radius: $border-radius-lg;
                        border: 1px solid var(--ks-border-secondary);
                        overflow: hidden;
                        background: var(--ks-background-primary);
                        box-shadow: 2px 3px 16px 0px var(--ks-shadows-light);

                        &-section {
                            max-width: 100vw;
                            width: 100%;
                            height: 100%;
                            display: flex;
                            opacity: 0;
                            position: absolute;
                            top: 0;
                            bottom: 0;
                            padding: 28px 24px;
                            // Sections are stacked: only the open one takes
                            // the cursor, the rest stay behind and inert.
                            pointer-events: none;

                            &.opacity-100 {
                                transition: opacity 700ms ease;
                                z-index: 1;
                                pointer-events: inherit;
                            }

                            .header-menu-content {
                                width: 100%;
                                height: 100%;
                                position: relative;
                                display: flex;
                                align-items: stretch;

                                .menu-columns {
                                    display: flex;
                                    flex: 1 1 auto;
                                    gap: 24px;
                                    min-width: 0;
                                }

                                .menu-column {
                                    display: flex;
                                    flex: 1 1 0;
                                    flex-direction: column;
                                    gap: 28px;
                                    min-width: 0;
                                }

                                .menu-group-heading {
                                    font-size: $font-size-xs;
                                    font-weight: 400;
                                    letter-spacing: 0.08em;
                                    text-transform: uppercase;
                                    color: var(--ks-content-tertiary);
                                    margin: 0 0 10px 28px;
                                }

                                ul {
                                    list-style: none;
                                    padding: 0;
                                    margin: 0;
                                    display: flex;
                                    flex-direction: column;
                                    gap: 4px;

                                    li {
                                        width: 100%;
                                    }
                                }

                                .dropdown-item {
                                    @include hover-square;
                                    @include hover-arrow;
                                    display: flex !important;
                                    align-items: flex-start;
                                    gap: 14px;
                                    width: 100%;
                                    padding: 12px 40px 12px 28px;
                                    border-radius: $border-radius-lg !important;
                                    white-space: normal;

                                    &.plain {
                                        padding: 8px 40px 8px 28px;
                                    }

                                    .item-text {
                                        display: flex;
                                        flex-direction: column;
                                        gap: 2px;
                                        min-width: 0;
                                    }

                                    .item-title {
                                        display: flex;
                                        align-items: center;
                                        flex-wrap: wrap;
                                        gap: 6px;
                                        font-size: $font-size-sm;
                                        font-weight: 600;
                                        color: var(--ks-content-primary);
                                        transition: color 0.2s ease;

                                        strong.tag {
                                            @include tag-badge;
                                            margin-left: 0;

                                            &:not(.hiring) {
                                                @include neutral-tag;
                                            }

                                            @include new-tag;
                                        }
                                    }

                                    &.plain .item-title {
                                        font-weight: 500;
                                    }

                                    .item-description {
                                        font-size: $font-size-xs;
                                        line-height: 1.5;
                                        color: var(--ks-content-secondary);
                                    }

                                    &:hover,
                                    &:focus-visible {
                                        background: $menu-hover-bg;
                                    }
                                }

                                .menu-rail {
                                    display: flex;
                                    flex: 0 0 300px;
                                    flex-direction: column;
                                    gap: 8px;
                                    margin: -28px -24px -28px 24px;
                                    padding: 20px 16px;
                                    background: var(--ks-background-secondary);
                                    border-left: 1px solid
                                        color-mix(in srgb, var(--ks-content-primary) 6%, transparent);

                                    .rail-card {
                                        @include hover-square;
                                        @include hover-arrow;
                                        display: flex;
                                        flex-direction: column;
                                        align-items: flex-start;
                                        gap: 6px;
                                        padding: 14px 40px 14px 28px;
                                        border-radius: $border-radius-lg;
                                        color: var(--ks-content-primary);

                                        strong.tag {
                                            @include tag-badge;
                                            @include neutral-tag;
                                            margin: 0 0 2px;
                                        }

                                        .rail-title {
                                            font-size: $font-size-sm;
                                            font-weight: 600;

                                        }

                                        .rail-description {
                                            font-size: $font-size-xs;
                                            line-height: 1.5;
                                            color: var(--ks-content-secondary);
                                        }

                                        &:hover,
                                        &:focus-visible {
                                            background: $menu-hover-bg;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    .navbar-brand {
        :deep(svg) {
            width: 180px;
            height: auto;
        }
    }

    .slack-icon {
        :deep(svg) {
            width: 16px;
            height: 16px;
            filter: brightness(0);
        }
    }

    .external-link-icon.material-design-icon {
        margin: 0;
        color: var(--ks-content-tertiary);

        :deep(svg) {
            width: 14px;
            height: 14px;
        }
    }
</style>

