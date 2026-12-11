import{j as e}from"./iframe-DxMl12f0.js";import{H as o}from"./Header-1mSqt5zG.js";import{P as p}from"./Page-C4vMnS5M.js";import{H as r}from"./HeaderLabel-cosSvo5M.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CBaJaAu5.js";import"./Box-BC1HL3Ls.js";import"./styled-ONfHsp8i.js";import"./Grid-BCWxXTZ2.js";import"./makeStyles-44VFrbh_.js";import"./Breadcrumbs-BSDhbqkd.js";import"./index-B9sM2jn7.js";import"./Popover-fIVcGZNK.js";import"./Modal-neZ_IMyq.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DEwBeo3j.js";import"./List-C0rZ6yzV.js";import"./ListContext-BTWKkEel.js";import"./ListItem-B9dO6LJp.js";import"./Link-ogMhPh6a.js";import"./index-CYqPPhrx.js";import"./lodash-wqgD02MN.js";import"./useApp-BKUmT3mR.js";import"./index-nzz-P8v-.js";import"./useAnalytics-U1ULjY1C.js";import"./Page-F0qHecAQ.js";import"./useMediaQuery-CqDcfrje.js";import"./Tooltip-DpEsDIem.js";import"./Popper-Dx2M7OBB.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
