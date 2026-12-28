import{j as t}from"./iframe-CCmbtHkd.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DnsPcxX5.js";import{w as l}from"./appWrappers-B9SGTenw.js";import{H as a}from"./Header-DDQ3vfPC.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DphPR1sj.js";import"./Grid-50IFksx-.js";import"./Link-nyPAt9r0.js";import"./index-mE4K84wM.js";import"./lodash-BbT_vlFs.js";import"./useApp-4YkUv3BD.js";import"./index-BcpZDzK2.js";import"./useAnalytics--U83tD0T.js";import"./makeStyles-js4Y9p03.js";import"./WebStorage-y_HvvysB.js";import"./useAsync-BJ8dVjxO.js";import"./useMountedState-DJBMfL0X.js";import"./componentData-5BMijLty.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-ws3oKAL4.js";import"./useIsomorphicLayoutEffect-D13AKCet.js";import"./openLink-Df-HDoBh.js";import"./BUIProvider-iLynH-if.js";import"./Helmet-CRQoHDsG.js";import"./Box-8pIwo5zj.js";import"./styled-B-PzB-WI.js";import"./Breadcrumbs-BqnZsW32.js";import"./index-B9sM2jn7.js";import"./Popover-D_gRnqu4.js";import"./Modal-BHJzU4UT.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-Bw78hnhL.js";import"./List-C1H_sfXE.js";import"./ListContext-CHp8u9A9.js";import"./ListItem-Be38Fh1G.js";import"./Page-0uZVab2K.js";import"./useMediaQuery-HoYdoU7x.js";import"./Tooltip-DSCsnZuR.js";import"./Popper-BQta1x6R.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  return <Header title="Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return <Header title="24hr Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...r.parameters?.docs?.source}}};const Q=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,Q as __namedExportsOrder,M as default};
