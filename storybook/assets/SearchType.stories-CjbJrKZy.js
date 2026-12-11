import{aJ as h,aK as y,aL as T,aM as x,aC as S,j as e,P as _,X as V}from"./iframe-DxMl12f0.js";import{M as j}from"./MenuBook-CMDykSTg.js";import{S as u}from"./SearchType-nQ0ntjra.js";import{s as g,M as P}from"./api-CKdTnr4I.js";import{S as R}from"./SearchContext-DNG97Zai.js";import{S as m}from"./Grid-BCWxXTZ2.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-D35Yx9sU.js";import"./useAsync-D6VzAJZ2.js";import"./useMountedState-B669mH9-.js";import"./translation-XLcnCa41.js";import"./Box-BC1HL3Ls.js";import"./styled-ONfHsp8i.js";import"./AccordionDetails-0xpdVhxf.js";import"./index-B9sM2jn7.js";import"./Collapse-CxMEEhG8.js";import"./List-C0rZ6yzV.js";import"./ListContext-BTWKkEel.js";import"./Divider-w3yAc4RN.js";import"./ListItem-B9dO6LJp.js";import"./ListItemIcon-DgytB8PB.js";import"./ListItemText-C-E6HPYW.js";import"./makeStyles-44VFrbh_.js";import"./Tabs-B_tAX4lU.js";import"./KeyboardArrowRight-KzPKyUHb.js";import"./FormLabel-MvLFxGeG.js";import"./formControlState-Dne0oXLR.js";import"./InputLabel-Clfrgsoj.js";import"./Select-Dbz2uf9A.js";import"./Popover-fIVcGZNK.js";import"./Modal-neZ_IMyq.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DEwBeo3j.js";import"./MenuItem--3vq70qS.js";import"./Checkbox-BiRYET1Y.js";import"./SwitchBase-CGMMhgYM.js";import"./Chip-ibg58NTM.js";import"./useAnalytics-U1ULjY1C.js";import"./lodash-wqgD02MN.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=p,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var c=n(T()),l=r(x()),p=(0,l.default)(c.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=p,o}var A=M();const b=S(A),Te={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const xe=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,xe as __namedExportsOrder,Te as default};
