import{j as e,r as o,Y as h}from"./iframe-CzZVRZU0.js";import{s as y,M as S}from"./api-Dh-6lEoM.js";import{c as L}from"./SearchResult-r5zHchm1.js";import{S as s}from"./SearchResultList-D2Xy57DT.js";import{S as q}from"./SearchContext-FcLL5dXf.js";import{L as f}from"./ListItemText-D5APogoC.js";import{H as x}from"./DefaultResultListItem-B1KW8njW.js";import{C as j}from"./icons-C6JHP_cD.js";import{w as P,c as C}from"./appWrappers-jIjQ8926.js";import{L as w}from"./ListItem-CRHgtt6w.js";import{L as A}from"./ListItemIcon-CynKr18G.js";import{c as _}from"./Plugin-Boa-Omit.js";import{S as R}from"./Grid-BqTtxVi1.js";import{L as W}from"./Link-BiJNgK-v.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DgBZVcH9.js";import"./useAsync-C0cHof4V.js";import"./useMountedState-j84ZLgUm.js";import"./lodash-Ft_0oI1_.js";import"./useElementFilter-Bl-ct3_R.js";import"./componentData-DPOWHkJu.js";import"./List-DL7a-7xc.js";import"./ListContext-DkwedvKu.js";import"./translation-B6isZD25.js";import"./EmptyState-C-QaMpx2.js";import"./makeStyles-Bc5iCsiz.js";import"./Progress-C5w_rfij.js";import"./LinearProgress-CdhGEFv6.js";import"./Box-CVnXsMDC.js";import"./styled-DRE1PaC8.js";import"./ResponseErrorPanel-Bls9O5je.js";import"./ErrorPanel-M7Vcs7rR.js";import"./WarningPanel-DUrXwcji.js";import"./ExpandMore-Zrumut7S.js";import"./AccordionDetails-NsW3MJgO.js";import"./index-B9sM2jn7.js";import"./Collapse-BLchmFJN.js";import"./MarkdownContent-BAfkhj91.js";import"./CopyTextButton-ZcLDFCl2.js";import"./useCopyToClipboard-DT7hi7f1.js";import"./Tooltip-BwIx5fV4.js";import"./useObjectRef-89ppGZMi.js";import"./useOverlayTriggerState-DqQt096m.js";import"./utils-DZzIAWh6.js";import"./filterDOMProps-B6383Y8d.js";import"./openLink-DRaBfkjW.js";import"./number-oT2UwiDS.js";import"./I18nProvider-B_1hUxlj.js";import"./useFocusRing-B2jgP_4t.js";import"./useControlledState-C9eLga7j.js";import"./useTooltipTriggerState--TWGVwtN.js";import"./animation-Cm0ykHih.js";import"./useHover-Cyo48DyX.js";import"./ButtonIcon-DalWThLR.js";import"./Button-BR51T3hZ.js";import"./Label-BK92ZW1H.js";import"./Hidden-CfnUyM6O.js";import"./useLabel-BfCeF3Og.js";import"./useLabels-CPcf_iMk.js";import"./useButton-BxptkFSH.js";import"./usePress-DW0hSUIG.js";import"./textSelection-COJG_F_x.js";import"./getMetaValue-BkI76IN5.js";import"./index-YyiY8xHO.js";import"./Divider-DITL7X6t.js";import"./CodeSnippet-BEFdZomJ.js";import"./useApp-nSd7fgbE.js";import"./index-pZYksnOW.js";import"./WebStorage-CRErOVKy.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-CW0rQPQb.js";import"./useIsomorphicLayoutEffect-CtSnwMKU.js";import"./BUIProvider-Bb_6HSyR.js";import"./useRouteRef-BRGGVnHC.js";import"./index-Du2s5goI.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
