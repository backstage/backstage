import{j as e}from"./iframe-DXvAtda5.js";import{H as o}from"./Header-CjSMrqW_.js";import{P as p}from"./Page-GEONsfCg.js";import{H as r}from"./HeaderLabel-BO8hr9fy.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-DEg4U6r7.js";import"./Box-CcibeTVJ.js";import"./styled-B61rYsDH.js";import"./Grid-C91OTGur.js";import"./makeStyles-CySbGGyK.js";import"./Breadcrumbs-BcVdj9aB.js";import"./index-B9sM2jn7.js";import"./Popover-CQUADVdB.js";import"./Modal-Bl2_n9o5.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-DKfppgtC.js";import"./List-Do5FOnMl.js";import"./ListContext-RaZA6zKo.js";import"./ListItem-B6wj7y7m.js";import"./Link-CVXmweTr.js";import"./index-CO3KnoaW.js";import"./lodash-Ds0cQHE3.js";import"./useApp-wlKBKes5.js";import"./index-C3tlpsOn.js";import"./useAnalytics-CGlkznGd.js";import"./Page-B_JfNjGW.js";import"./useMediaQuery-DwcHkSVm.js";import"./Tooltip-BqQcF6UK.js";import"./Popper-DvvlpDCz.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
