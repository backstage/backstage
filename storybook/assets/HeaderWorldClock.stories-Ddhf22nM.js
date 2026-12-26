import{j as t}from"./iframe-CD2zXzcs.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BJrh_Wji.js";import{w as l}from"./appWrappers-DfBhGmXL.js";import{H as a}from"./Header-CKiVc_83.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-eKRphCrK.js";import"./Grid-CZwobmWM.js";import"./Link-B4oycd41.js";import"./index-Dl8vGag4.js";import"./lodash-B4l-vJgg.js";import"./useApp-BMLpxTTn.js";import"./index-Beao2-J4.js";import"./useAnalytics-C4W8stco.js";import"./makeStyles-CT29PzW4.js";import"./WebStorage-TQuWK4fb.js";import"./useAsync-CoflnOJI.js";import"./useMountedState-D9BIT7C_.js";import"./componentData-DkgCQWH1.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-BekcnNJZ.js";import"./useIsomorphicLayoutEffect-D9kiV03B.js";import"./openLink-BXXgcBlN.js";import"./BUIProvider-BNGSG2qf.js";import"./Helmet-5DT5Be5d.js";import"./Box-DzCkmBZm.js";import"./styled-B9gxmXwu.js";import"./Breadcrumbs-DI09g-Hd.js";import"./index-B9sM2jn7.js";import"./Popover-ZETqltpG.js";import"./Modal-DogqlWFq.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BLks5_L4.js";import"./List-yPf__Dqy.js";import"./ListContext-Iz-zyCow.js";import"./ListItem-BihC3at1.js";import"./Page-zAJDqhxR.js";import"./useMediaQuery-BjOJqlHf.js";import"./Tooltip-BNXyi0Fz.js";import"./Popper-D7J7bHtT.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
