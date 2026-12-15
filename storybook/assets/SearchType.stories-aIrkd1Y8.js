import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-lfC7jl7C.js";import{M as j}from"./MenuBook-DaNVAydL.js";import{S as u}from"./SearchType-CxF3ldfk.js";import{s as g,M as P}from"./api-Od1LKFi0.js";import{S as R}from"./SearchContext-BK31WNfD.js";import{S as m}from"./Grid-Cm1tal2q.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-BUBicLUS.js";import"./useAsync-D-jCH9uK.js";import"./useMountedState-TbjaU7Dy.js";import"./translation-CM46c6Lp.js";import"./Box-CwMru1Pq.js";import"./styled-aB_792MA.js";import"./AccordionDetails-Ba8vQK03.js";import"./index-B9sM2jn7.js";import"./Collapse-hHcdJSVt.js";import"./List-C8UpW5u0.js";import"./ListContext-B9QR-Z3k.js";import"./Separator-D1cPKYzd.js";import"./Separator-gYBzolLz.js";import"./utils-C8LdJ9dx.js";import"./useObjectRef-BiwgDkDQ.js";import"./filterDOMProps-48ztgx5K.js";import"./CollectionBuilder-B2EPxfRu.js";import"./Hidden-BHmxfTe0.js";import"./ListItem-1cBYsync.js";import"./ListItemIcon-BEcR82zT.js";import"./ListItemText-gZ03Knhv.js";import"./makeStyles-Bgh-0x3-.js";import"./Tabs-BN_kREvJ.js";import"./KeyboardArrowRight-DhMxZHv-.js";import"./FormLabel-li3VhQDL.js";import"./formControlState-XIj78RMu.js";import"./InputLabel-C7t5Gc5H.js";import"./Select-BmA7tbI9.js";import"./Popover-DeReR3C0.js";import"./Modal-DpJLosgn.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DXZ4IKOs.js";import"./MenuItem-EbP0Uhm8.js";import"./Checkbox-Dbz8iCYt.js";import"./SwitchBase-D9Ito7jP.js";import"./Chip-BUZWa16D.js";import"./useAnalytics-DZbBlTdd.js";import"./lodash-DqeHHF7v.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),ge={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
}`,...s.parameters?.docs?.source}}};const Pe=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Pe as __namedExportsOrder,ge as default};
