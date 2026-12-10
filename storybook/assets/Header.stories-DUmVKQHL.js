import{j as e}from"./iframe-Xqj5exDl.js";import{H as o}from"./Header-BXTnGrBh.js";import{P as p}from"./Page-DonKpq4E.js";import{H as r}from"./HeaderLabel-D3XRjSW4.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BrV5D6L8.js";import"./Box-DuWJwARr.js";import"./styled-CiAGlbhE.js";import"./Grid-Hy0dlM_k.js";import"./makeStyles-CtoWRnlV.js";import"./Breadcrumbs-BUKBe1aZ.js";import"./index-B9sM2jn7.js";import"./Popover-B914t3cj.js";import"./Modal-C_8_B0i1.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-5vMD--hr.js";import"./List-AeFJC1k5.js";import"./ListContext-No5w5Upa.js";import"./ListItem-D-cz_zQ3.js";import"./Link-PMSAwojS.js";import"./index-CNiz3oPz.js";import"./lodash-aPqeqUtF.js";import"./useApp-DWMOCidb.js";import"./index-DVwbtEVk.js";import"./useAnalytics-C9KFNZue.js";import"./Page-1lDSSMod.js";import"./useMediaQuery-BM0xLe7X.js";import"./Tooltip-_zGeWD3r.js";import"./Popper-DO79bzQ4.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
