import{j as t}from"./iframe-DxMl12f0.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-eZ6DwjNi.js";import{w as l}from"./appWrappers-C_ticbkj.js";import{H as a}from"./Header-1mSqt5zG.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-cosSvo5M.js";import"./Grid-BCWxXTZ2.js";import"./Link-ogMhPh6a.js";import"./index-CYqPPhrx.js";import"./lodash-wqgD02MN.js";import"./useApp-BKUmT3mR.js";import"./index-nzz-P8v-.js";import"./useAnalytics-U1ULjY1C.js";import"./makeStyles-44VFrbh_.js";import"./WebStorage-Cdsp1CpG.js";import"./useAsync-D6VzAJZ2.js";import"./useMountedState-B669mH9-.js";import"./componentData-CEy4qOD7.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-C29aemDi.js";import"./useIsomorphicLayoutEffect-DSuJCO6t.js";import"./BUIProvider-CODZF7Gz.js";import"./Helmet-CBaJaAu5.js";import"./Box-BC1HL3Ls.js";import"./styled-ONfHsp8i.js";import"./Breadcrumbs-BSDhbqkd.js";import"./index-B9sM2jn7.js";import"./Popover-fIVcGZNK.js";import"./Modal-neZ_IMyq.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DEwBeo3j.js";import"./List-C0rZ6yzV.js";import"./ListContext-BTWKkEel.js";import"./ListItem-B9dO6LJp.js";import"./Page-F0qHecAQ.js";import"./useMediaQuery-CqDcfrje.js";import"./Tooltip-DpEsDIem.js";import"./Popper-Dx2M7OBB.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
}`,...r.parameters?.docs?.source}}};const M=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,M as __namedExportsOrder,L as default};
