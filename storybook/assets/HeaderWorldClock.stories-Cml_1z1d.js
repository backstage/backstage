import{j as t}from"./iframe-DXvAtda5.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DnC6uGdi.js";import{w as l}from"./appWrappers-DJFl8kP8.js";import{H as a}from"./Header-CjSMrqW_.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BO8hr9fy.js";import"./Grid-C91OTGur.js";import"./Link-CVXmweTr.js";import"./index-CO3KnoaW.js";import"./lodash-Ds0cQHE3.js";import"./useApp-wlKBKes5.js";import"./index-C3tlpsOn.js";import"./useAnalytics-CGlkznGd.js";import"./makeStyles-CySbGGyK.js";import"./WebStorage-Bdfn4AZ6.js";import"./useAsync-DnuayBv9.js";import"./useMountedState-BUGUC0sn.js";import"./componentData-BKKRN_ZO.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-tuPYqdr0.js";import"./useIsomorphicLayoutEffect-B9rq2s3H.js";import"./openLink-Da7g8WYq.js";import"./BUIProvider-B6pljkMO.js";import"./Helmet-DEg4U6r7.js";import"./Box-CcibeTVJ.js";import"./styled-B61rYsDH.js";import"./Breadcrumbs-BcVdj9aB.js";import"./index-B9sM2jn7.js";import"./Popover-CQUADVdB.js";import"./Modal-Bl2_n9o5.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-DKfppgtC.js";import"./List-Do5FOnMl.js";import"./ListContext-RaZA6zKo.js";import"./ListItem-B6wj7y7m.js";import"./Page-B_JfNjGW.js";import"./useMediaQuery-DwcHkSVm.js";import"./Tooltip-BqQcF6UK.js";import"./Popper-DvvlpDCz.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
