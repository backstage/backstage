import{j as e}from"./iframe-C4SoTSOG.js";import{H as o}from"./Header-aJaRv77p.js";import{P as p}from"./Page-DwPZpUcZ.js";import{H as r}from"./HeaderLabel-DvnUczfr.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-AzQFfPTV.js";import"./Box-4_FKlsTX.js";import"./styled-BZoj_5jb.js";import"./Grid-DagZbiyR.js";import"./makeStyles-C5YmILod.js";import"./Breadcrumbs-DaMAvBT2.js";import"./index-B9sM2jn7.js";import"./Popover-DWjbigUe.js";import"./Modal-JCwbnsRW.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DdLSqdYJ.js";import"./List-BjfExLWR.js";import"./ListContext-KvsVxSIx.js";import"./ListItem-B0k8OQ6l.js";import"./Link-NdHrk9Tw.js";import"./index-pZ7yfnhk.js";import"./lodash-TIqHiRPn.js";import"./useApp-CQC1Ahil.js";import"./index-DJHllSuw.js";import"./useAnalytics-BcGzQ_oV.js";import"./Page-hK2613Nr.js";import"./useMediaQuery-epJA3WIB.js";import"./Tooltip-Br2YAlL6.js";import"./Popper-S7rAtv5N.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
