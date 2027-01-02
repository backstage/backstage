import{j as e}from"./iframe-BNlXRYEK.js";import{H as o}from"./Header-DYQm1gZL.js";import{P as p}from"./Page-CNrmpQRG.js";import{H as r}from"./HeaderLabel-DNDjHf0b.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CdVmHSUF.js";import"./Box-CWU-eLVr.js";import"./styled-CEMagi2J.js";import"./Grid-Bmkg7QZS.js";import"./makeStyles-BQH-pR7l.js";import"./Breadcrumbs-C92dEGcQ.js";import"./index-B9sM2jn7.js";import"./Popover-CXU-3FNT.js";import"./Modal-D_FWR5mw.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-D1SvuqEC.js";import"./List-Be_IZXOy.js";import"./ListContext-DJycb_06.js";import"./ListItem-hmlZRqw5.js";import"./Link-uS5oDYLC.js";import"./index-BCOPZXyV.js";import"./lodash-D6VhpK7m.js";import"./useApp-CdUwYFA7.js";import"./index-BV-7PmTv.js";import"./useAnalytics-BPj4m5rb.js";import"./Page-DRZcZmjP.js";import"./useMediaQuery-BLMFaO9_.js";import"./Tooltip-D2Pf4tD0.js";import"./Popper-BdDO4VQz.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
